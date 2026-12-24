"use client";

import NoteForm from "./NoteForm";
import type { NoteSave } from "./NoteForm";
import type { ParcelProps } from "@/lib/types";

/** 새 메모를 적는 모달. 쓰던 글을 날리지 않도록 바깥을 눌러도 닫지 않는다 */
export default function NoteModal({
  parcel,
  busy,
  onSave,
  onClose,
  onSaved,
}: {
  parcel: ParcelProps;
  busy: boolean;
  onSave: NoteSave;
  onClose: () => void;
  onSaved: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`논현동 ${parcel.jibun} 메모 남기기`}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-xl border border-amber-400 bg-yellow-200 p-4 shadow-2xl">
        <div className="mb-2 flex items-center">
          <h2 className="text-sm font-semibold text-slate-900">논현동 {parcel.jibun} 메모</h2>
          <button
            onClick={onClose}
            aria-label="닫기"
            className="ml-auto h-7 w-7 rounded text-stone-700 transition hover:bg-yellow-300 hover:text-black"
          >
            ✕
          </button>
        </div>
        <NoteForm
          pnu={parcel.pnu}
          jibun={parcel.jibun}
          busy={busy}
          rows={7}
          onSave={onSave}
          onCancel={onClose}
          onSaved={onSaved}
        />
      </div>
    </div>
  );
}
