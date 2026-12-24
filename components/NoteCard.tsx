"use client";

import { noteTagOf } from "@/lib/noteTags";
import type { ParcelNote, ParcelProps } from "@/lib/types";

/** 메모가 없으면 새 메모 모달을, 있으면 지도 꼬리표 아래 상자를 수정 상태로 연다 */
export type NoteOpen = (parcel: ParcelProps) => void;

/**
 * 필지 카드 안의 메모 줄. 현장에서 들은 말이나 확인할 거리를 지번에 붙여 둔다.
 * 지도 색·제출률과는 상관없는 글이라 편집 모드가 아니어도 적고 고칠 수 있다 (변경 기록에는 남는다).
 * 적고 고치는 일은 여기서 하지 않는다 — NoteModal(새 메모)과 NoteBox(지도 위)가 맡는다.
 */
export default function NoteCard({
  parcel,
  note,
  onOpen,
}: {
  parcel: ParcelProps;
  note: ParcelNote | undefined;
  onOpen: NoteOpen;
}) {
  if (!note) {
    return (
      <button
        onClick={() => onOpen(parcel)}
        className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-md border border-dashed border-pink-500/60 bg-pink-500/10 py-1.5 text-xs font-medium text-pink-300 transition hover:border-pink-400 hover:bg-pink-500/20 hover:text-pink-200"
      >
        <span className="text-sm leading-none">+</span> 메모 남기기
      </button>
    );
  }

  const tag = noteTagOf(note.tag);
  return (
    <div className="mt-1 flex items-center gap-1.5 rounded border border-pink-500/30 bg-pink-500/5 px-1.5 py-1 text-[11px]">
      <span
        className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
        style={{ background: tag.color }}
      >
        {tag.label}
      </span>
      <span title={note.text} className="min-w-0 flex-1 truncate text-slate-300">
        {note.text.replace(/\s+/g, " ")}
      </span>
      <button
        onClick={() => onOpen(parcel)}
        className="shrink-0 rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 transition hover:border-pink-500 hover:text-pink-300"
      >
        수정
      </button>
    </div>
  );
}
