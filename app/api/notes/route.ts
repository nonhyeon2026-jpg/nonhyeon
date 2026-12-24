import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/admin";
import { recordHistory } from "@/lib/history";
import { classifyNote } from "@/lib/noteClassify";
import { NOTE_MAX, readNote, readNotes, saveNote } from "@/lib/noteStore";
import { isNoteTag } from "@/lib/noteTags";
import type { NoteTag } from "@/lib/noteTags";
import type { NoteTagBy } from "@/lib/types";

export const dynamic = "force-dynamic";

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

/** 메모도 관리자번호로 들어온 사람만 보고 고친다 */
async function requireAdmin(): Promise<{ user: string } | { denied: NextResponse }> {
  const user = await currentAdmin();
  return user ? { user } : { denied: fail("관리자번호를 넣고 들어와야 합니다", 401) };
}

export async function GET() {
  const auth = await requireAdmin();
  if ("denied" in auth) return auth.denied;
  try {
    return NextResponse.json(await readNotes());
  } catch (e) {
    return fail((e as Error).message, 503);
  }
}

/**
 * 지번 하나의 메모 저장. 빈 글이면 지운다.
 * tag 를 주면 사람이 고른 것으로 두고, null 이면 laya 로 자동 분류한다.
 * 아예 없으면(태그를 모르는 옛 화면) 사람이 골라 둔 태그는 지킨다.
 */
export async function PUT(req: Request) {
  const auth = await requireAdmin();
  if ("denied" in auth) return auth.denied;

  let input: { pnu?: string; jibun?: string; text?: string; tag?: unknown };
  try {
    input = await req.json();
  } catch {
    return fail("잘못된 요청 본문");
  }

  const pnu = String(input.pnu ?? "").trim();
  const jibun = String(input.jibun ?? "").trim();
  if (!pnu || !jibun) return fail("pnu 와 jibun 이 필요합니다");
  // 줄바꿈은 \n 하나로, 앞뒤 빈칸은 걷어낸다
  const text = String(input.text ?? "").replace(/\r\n?/g, "\n").trim();
  if (text.length > NOTE_MAX) return fail(`메모는 ${NOTE_MAX.toLocaleString()}자까지 적을 수 있습니다`);

  if (input.tag != null && !isNoteTag(input.tag)) return fail("모르는 메모 태그입니다");

  try {
    const before = await readNote(pnu);
    if (!text && !before) return NextResponse.json({ pnu, note: null });

    const picked: NoteTag | null =
      input.tag === undefined ? (before?.tagBy === "user" && before.tag) || null : (input.tag as NoteTag | null);
    // 글도 태그도 그대로면 다시 쓰지 않는다. 자동 분류에 실패했던 메모는 다시 저장하면 또 해 본다
    const sameTag = picked ? before?.tagBy === "user" && before.tag === picked : before?.tagBy === "ai";
    if (before?.text === text && sameTag) return NextResponse.json({ pnu, note: before });

    let tag: NoteTag = "etc";
    let tagBy: NoteTagBy = "user";
    if (picked) tag = picked;
    else if (text) {
      const auto = await classifyNote(text);
      tag = auto ?? "etc";
      tagBy = auto ? "ai" : "failed";
    }
    const note = await saveNote(pnu, jibun, text, tag, tagBy);
    await recordHistory(auth.user, {
      kind: "note",
      action: note ? "note" : "noteDelete",
      pnu,
      jibun,
      before: before?.text ?? null,
      after: note?.text ?? null,
      ...(before?.tag !== note?.tag && { tagBefore: before?.tag ?? null, tagAfter: note?.tag ?? null }),
    });
    return NextResponse.json({ pnu, note });
  } catch (e) {
    return fail((e as Error).message, 500);
  }
}
