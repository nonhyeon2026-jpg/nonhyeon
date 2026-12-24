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
        className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs leading-relaxed text-slate-100 outline-none placeholder:text-slate-600 focus:border-pink-500"
      />
      <div className={`text-right text-[10px] ${text.length > NOTE_MAX ? "text-red-400" : "text-slate-500"}`}>
        {text.length.toLocaleString()}/{NOTE_MAX.toLocaleString()}
      </div>
      <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label="메모 태그">
        {[{ key: null, label: "AI 자동", color: "#475569" }, ...NOTE_TAGS].map((t) => (
          <button
            key={t.key ?? "auto"}
            onClick={() => setTag(t.key)}
            aria-pressed={tag === t.key}
            className={`rounded-full border px-2 py-0.5 text-[10px] transition ${
              tag === t.key ? "font-medium text-white" : "text-slate-400 hover:text-slate-200"
            }`}
            style={{ borderColor: t.color, background: tag === t.key ? t.color : "transparent" }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <button
          onClick={() => save(text)}
          disabled={blocked}
          className="rounded bg-pink-600 px-2.5 py-1 font-medium text-white transition hover:bg-pink-500 disabled:opacity-50"
        >
          {busy ? "저장 중…" : "저장"}
        </button>
        <button
          onClick={onCancel}
          className="rounded border border-slate-700 px-2.5 py-1 text-slate-300 transition hover:bg-slate-800"
        >
          취소
        </button>
        {note && (
          <button
            onClick={() => window.confirm(`논현동 ${jibun} 메모를 지울까요?`) && save("")}
            disabled={busy}
            className="ml-auto text-slate-500 transition hover:text-red-400 disabled:opacity-50"
          >
            지우기
          </button>
        )}
      </div>
    </div>
  );
}
