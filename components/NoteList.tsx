"use client";

import type { NoteMap, ParcelProps } from "@/lib/types";
import { NOTE_COLOR } from "./noteBadge";

/**
 * 상단 "메모" 를 켰을 때 뜨는 목록 카드. 메모가 있는 지번을 최근 고친 순으로 모으고,
 * 누르면 그 필지로 간다. 지도에는 같은 지번에 분홍 테두리와 "메모" 꼬리표가 붙는다.
 */
export default function NoteList({
  notes,
  propsOf,
  onFocus,
  compact = false,
}: {
  notes: NoteMap;
  propsOf: Map<string, ParcelProps>;
  onFocus: (props: ParcelProps) => void;
  /** 좁은 화면용 — 개수만 */
  compact?: boolean;
}) {
  const list = Object.values(notes).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  if (compact) {
    return (
      <div className="pointer-events-auto rounded-lg border border-pink-500/50 bg-slate-900/90 px-2.5 py-1.5 text-left shadow-lg backdrop-blur">
        <div className="text-[10px] text-slate-400">
          메모 <span className="text-sm font-semibold text-pink-300">{list.length}</span>필지 · 꼬리표를
          누르면 열립니다
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto flex max-h-[40vh] shrink-0 flex-col rounded-xl border border-pink-500/50 bg-slate-900/90 px-3.5 py-3 shadow-lg backdrop-blur">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 shrink-0 rounded-sm border-2" style={{ borderColor: NOTE_COLOR }} />
        <span className="text-xs font-medium text-slate-200">메모</span>
        <span className="ml-auto text-xs font-semibold text-pink-300">{list.length}필지</span>
      </div>

      {list.length === 0 ? (
        <p className="mt-2 text-[11px] leading-snug text-slate-500">
          아직 메모가 없습니다. 지번을 고르고 카드의 "메모 남기기" 를 누르세요.
        </p>
      ) : (
        <ul className="thin-scroll mt-2 min-h-0 space-y-0.5 overflow-y-auto">
          {list.map((n) => {
            const props = propsOf.get(n.pnu);
            return (
              <li key={n.pnu}>
                <button
                  disabled={!props}
                  onClick={() => props && onFocus(props)}
                  title={n.text}
                  className="w-full rounded px-1.5 py-1 text-left text-[11px] transition hover:bg-slate-800 disabled:opacity-50"
                >
                  <span className="text-slate-200">논현동 {n.jibun}</span>
                  <span className="block truncate text-[10px] text-slate-400">
                    {n.text.replace(/\s+/g, " ")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
