import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/admin";
import { recordHistory } from "@/lib/history";
import { NOTE_MAX, readNote, readNotes, saveNote } from "@/lib/noteStore";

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

/** 지번 하나의 메모 저장. 빈 글이면 지운다 */
export async function PUT(req: Request) {
  const auth = await requireAdmin();
  if ("denied" in auth) return auth.denied;

  let input: { pnu?: string; jibun?: string; text?: string };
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

  try {
    const before = await readNote(pnu);
    if ((before?.text ?? "") === text) return NextResponse.json({ pnu, note: before });
    const note = await saveNote(pnu, jibun, text);
    await recordHistory(auth.user, {
      kind: "note",
      action: note ? "note" : "noteDelete",
      pnu,
      jibun,
      before: before?.text ?? null,
      after: note?.text ?? null,
    });
    return NextResponse.json({ pnu, note });
  } catch (e) {
    return fail((e as Error).message, 500);
  }
}
