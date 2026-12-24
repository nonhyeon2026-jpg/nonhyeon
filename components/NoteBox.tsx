"use client";

import NoteForm from "./NoteForm";
import type { NoteSave } from "./NoteForm";
import { noteTagOf } from "@/lib/noteTags";
import type { ParcelNote } from "@/lib/types";

/** 지도의 메모 꼬리표 바로 아래에 뜨는 내용 상자. 그 자리에서 고친다 */
export default function NoteBox({
  note,
  editing,
  busy,
  onEditingChange,
  onSave,
  onClose,
}: {
  note: ParcelNote;
  editing: boolean;
  busy: boolean;
  onEditingChange: (editing: boolean) => void;
  onSave: NoteSave;
  onClose: () => void;
}) {
  const tag = noteTagOf(note.tag);
  return (
    <div
      role="group"
      aria-label={`논현동 ${note.jibun} 메모`}
      className="rounded-lg border-2 bg-slate-900 px-2.5 pb-2 pt-1.5 text-left font-sans text-slate-100 shadow-2xl"
      style={{ borderColor: tag.color }}
    >
      <div className="mb-1 flex items-center gap-1.5">
        <span className="truncate text-xs font-semibold">논현동 {note.jibun}</span>
        <span
          title={note.tagBy === "user" ? "직접 고른 태그" : "자동 분류한 태그 — 수정에서 바꿀 수 있습니다"}
          className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium text-white"
          style={{ background: tag.color }}
        >
          {tag.label}
        </span>
        <button
          onClick={onClose}
          aria-label="메모 닫기"
          className="-mr-1 ml-auto h-6 w-6 shrink-0 rounded text-sm leading-none text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
        >
          ✕
        </button>
      </div>
      {editing ? (
        <NoteForm
          pnu={note.pnu}
          jibun={note.jibun}
          note={note}
          busy={busy}
          rows={4}
          onSave={onSave}
          onCancel={() => onEditingChange(false)}
          onSaved={() => onEditingChange(false)}
        />
      ) : (
        <>
          <p className="thin-scroll max-h-40 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-200">
            {note.text}
          </p>
          <div className="mt-1.5 flex items-center text-[10px] text-slate-500">
            {new Date(note.updatedAt).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" })}
            <button
              onClick={() => onEditingChange(true)}
              className="ml-auto rounded border border-slate-700 px-2 py-0.5 text-slate-300 transition hover:border-pink-500 hover:text-pink-300"
            >
              수정
            </button>
          </div>
        </>
      )}
    </div>
  );
}
