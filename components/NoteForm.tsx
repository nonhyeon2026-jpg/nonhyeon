"use client";

import { useEffect, useRef, useState } from "react";
import { NOTE_TAGS } from "@/lib/noteTags";
import type { NoteTag } from "@/lib/noteTags";
import type { ParcelNote } from "@/lib/types";

/** 메모 저장 함수. 빈 글이면 지운다. tag 가 null 이면 자동 분류. 성공하면 true */
export type NoteSave = (
  pnu: string,
  jibun: string,
  text: string,
  tag: NoteTag | null,
) => Promise<boolean>;

/** 서버(lib/noteStore.ts 의 NOTE_MAX)와 같은 값 */
const NOTE_MAX = 2000;

/** 메모 글과 태그를 적는 칸. 새 메모 모달(NoteModal)과 지도 위 상자(NoteBox)가 함께 쓴다 */
export default function NoteForm({
  pnu,
  jibun,
  note,
  busy,
  rows,
  onSave,
  onCancel,
  onSaved,
}: {
  pnu: string;
  jibun: string;
  /** 고치는 메모. 없으면 새 메모 */
  note?: ParcelNote;
  busy: boolean;
  rows: number;
  onSave: NoteSave;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [text, setText] = useState(note?.text ?? "");
  /** 사람이 고른 태그. null 이면 저장할 때 AI 가 고른다 */
  const [tag, setTag] = useState<NoteTag | null>(note?.tagBy === "user" ? (note.tag ?? null) : null);
  const area = useRef<HTMLTextAreaElement>(null);

  // 지도 안에서 초점을 주면 브라우저가 지도 틀을 스크롤해 버리므로 막는다
  useEffect(() => area.current?.focus({ preventScroll: true }), []);

  const blocked = busy || text.length > NOTE_MAX || (!note && !text.trim());
  const save = async (value: string) => {
    if (await onSave(pnu, jibun, value, tag)) onSaved();
  };

  return (
    <div className="text-[11px]">
      <textarea
        ref={area}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape") onCancel();
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !blocked) save(text);
        }}
        rows={rows}
        aria-label={`논현동 ${jibun} 메모`}
        placeholder="이 지번에 남길 메모 (Ctrl+Enter 저장 · Esc 취소)"
        className="w-full resize-y rounded border border-amber-400 bg-yellow-50 px-2 py-1 text-xs leading-relaxed text-slate-900 outline-none placeholder:text-stone-500 focus:border-amber-700"
      />
      <div className={`text-right text-[10px] ${text.length > NOTE_MAX ? "font-semibold text-red-700" : "text-stone-600"}`}>
        {text.length.toLocaleString()}/{NOTE_MAX.toLocaleString()}
      </div>
      <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label="메모 태그">
        {[{ key: null, label: "AI 자동", color: "#475569" }, ...NOTE_TAGS].map((t) => (
          <button
            key={t.key ?? "auto"}
            onClick={() => setTag(t.key)}
            aria-pressed={tag === t.key}
            className={`rounded-full border px-2 py-0.5 text-[10px] transition ${
              tag === t.key ? "font-medium text-white" : "text-stone-700 hover:text-black"
            }`}
            style={{ borderColor: t.color, background: tag === t.key ? t.color : "#fefce8" }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <button
          onClick={() => save(text)}
          disabled={blocked}
          className="rounded bg-amber-800 px-2.5 py-1 font-medium text-white transition hover:bg-amber-700 disabled:opacity-50"
        >
          {busy ? "저장 중…" : "저장"}
        </button>
        <button
          onClick={onCancel}
          className="rounded border border-amber-500 px-2.5 py-1 text-stone-800 transition hover:bg-yellow-300"
        >
          취소
        </button>
        {note && (
          <button
            onClick={() => window.confirm(`논현동 ${jibun} 메모를 지울까요?`) && save("")}
            disabled={busy}
            className="ml-auto text-stone-600 transition hover:text-red-700 disabled:opacity-50"
          >
            지우기
          </button>
        )}
      </div>
    </div>
  );
}
