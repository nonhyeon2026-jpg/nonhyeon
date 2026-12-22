"use client";

import { useEffect, useRef, useState } from "react";
import type { ParcelNote, ParcelProps } from "@/lib/types";

/** 메모 저장 함수. 빈 글이면 지운다. 성공하면 true */
export type NoteSave = (pnu: string, jibun: string, text: string) => Promise<boolean>;

/** 서버(lib/noteStore.ts 의 NOTE_MAX)와 같은 값 */
const NOTE_MAX = 2000;

const when = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/**
 * 지번 메모. 현장에서 들은 말이나 확인할 거리를 지번에 붙여 둔다.
 * 지도 색·제출률과는 상관없는 글이라 편집 모드가 아니어도 적고 고칠 수 있다 (변경 기록에는 남는다).
 * 부모는 key={pnu} 로 그려 지번을 바꾸면 쓰던 글이 따라가지 않게 한다.
 */
export default function NoteCard({
  parcel,
  note,
  busy,
  onSave,
}: {
  parcel: ParcelProps;
  note: ParcelNote | undefined;
  busy: boolean;
  onSave: NoteSave;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note?.text ?? "");
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing) area.current?.focus();
  }, [editing]);

  const open = () => {
    setText(note?.text ?? "");
    setEditing(true);
  };

  const save = async (value: string) => {
    if (await onSave(parcel.pnu, parcel.jibun, value)) setEditing(false);
  };

  if (editing) {
    const over = text.length > NOTE_MAX;
    return (
      <div className="mt-1 rounded border border-pink-500/40 bg-slate-950/80 px-2 py-2 text-[11px]">
        <div className="mb-1 flex items-center">
          <span className="font-semibold text-pink-300">메모</span>
          <span className={`ml-auto text-[10px] ${over ? "text-red-400" : "text-slate-600"}`}>
            {text.length.toLocaleString()}/{NOTE_MAX.toLocaleString()}
          </span>
        </div>
        <textarea
          ref={area}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setEditing(false);
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !over) save(text);
          }}
          rows={4}
          placeholder="이 지번에 남길 메모 (Ctrl+Enter 저장 · Esc 취소)"
          className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs leading-relaxed text-slate-100 outline-none placeholder:text-slate-600 focus:border-pink-500"
        />
        <div className="mt-1.5 flex items-center gap-1.5">
          <button
            onClick={() => save(text)}
            disabled={busy || over}
            className="rounded bg-pink-600 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-pink-500 disabled:opacity-50"
          >
            저장
          </button>
          <button
            onClick={() => setEditing(false)}
            className="rounded border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 transition hover:bg-slate-800"
          >
            취소
          </button>
          {note && (
            <button
              onClick={() => window.confirm(`논현동 ${parcel.jibun} 메모를 지울까요?`) && save("")}
              disabled={busy}
              className="ml-auto text-[11px] text-slate-500 transition hover:text-red-400 disabled:opacity-50"
            >
              지우기
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!note) {
    return (
      <button
        onClick={open}
        className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-md border border-dashed border-pink-500/60 bg-pink-500/10 py-1.5 text-xs font-medium text-pink-300 transition hover:border-pink-400 hover:bg-pink-500/20 hover:text-pink-200"
      >
        <span className="text-sm leading-none">+</span> 메모 남기기
      </button>
    );
  }

  return (
    <div className="mt-1 rounded border border-pink-500/30 bg-pink-500/5 px-1.5 py-1 text-[11px]">
      <div className="flex items-center gap-1.5">
        <span className="text-pink-300">메모</span>
        <span className="text-[10px] text-slate-600">{when(note.updatedAt)}</span>
        <button
          onClick={open}
          className="ml-auto rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 transition hover:border-pink-500 hover:text-pink-300"
        >
          수정
        </button>
      </div>
      <p className="thin-scroll mt-0.5 max-h-32 overflow-y-auto whitespace-pre-wrap break-words leading-relaxed text-slate-200">
        {note.text}
      </p>
    </div>
  );
}
