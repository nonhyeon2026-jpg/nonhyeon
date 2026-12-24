"use client";

import { NOTE_TAGS, noteTagOf } from "@/lib/noteTags";
import type { NoteTag } from "@/lib/noteTags";
import type { NoteMap, ParcelProps } from "@/lib/types";

/**
 * 상단 "메모" 를 켰을 때 뜨는 목록 카드. 메모를 태그별로 묶고 묶음 안에서는 최근 고친 순으로 둔다.
 * 묶음 이름을 누르면 그 태그를 목록에서 접고 지도에서도 감춘다. 지번을 누르면 그 필지로 간다.
 */
export default function NoteList({
  notes,
  hiddenTags,
  onToggleTag,
  propsOf,
  onFocus,
  compact = false,
}: {
  notes: NoteMap;
  hiddenTags: Set<NoteTag>;
  onToggleTag: (tag: NoteTag) => void;
  propsOf: Map<string, ParcelProps>;
  onFocus: (props: ParcelProps) => void;
  /** 좁은 화면용 — 태그별 개수만 */
  compact?: boolean;
}) {
  const list = Object.values(notes).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const groups = NOTE_TAGS.map((tag) => ({
    ...tag,
    items: list.filter((n) => noteTagOf(n.tag).key === tag.key),
    hidden: hiddenTags.has(tag.key),
  })).filter((g) => g.items.length > 0);

  if (compact) {
    return (
      <div className="pointer-events-auto rounded-lg border border-pink-500/50 bg-slate-900/90 px-2.5 py-1.5 text-left shadow-lg backdrop-blur">
        <div className="text-[10px] text-slate-400">
          메모 <span className="text-sm font-semibold text-pink-300">{list.length}</span>필지 · 꼬리표를
          누르면 열립니다
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {groups.map((g) => (
            <button
              key={g.key}
              onClick={() => onToggleTag(g.key)}
              aria-pressed={!g.hidden}
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium text-white ${g.hidden ? "opacity-40" : ""}`}
              style={{ background: g.color }}
            >
              {g.short} {g.items.length}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto flex max-h-[40vh] shrink-0 flex-col rounded-xl border border-pink-500/50 bg-slate-900/90 px-3.5 py-3 shadow-lg backdrop-blur">
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-slate-200">메모</span>
        <span className="ml-auto text-xs font-semibold text-pink-300">{list.length}필지</span>
      </div>

      {list.length === 0 ? (
        <p className="mt-2 text-[11px] leading-snug text-slate-500">
          아직 메모가 없습니다. 지번을 고르고 카드의 "메모 남기기" 를 누르세요.
        </p>
      ) : (
        <div className="thin-scroll mt-2 min-h-0 space-y-1 overflow-y-auto">
          {groups.map((g) => (
            <section key={g.key}>
              <button
                onClick={() => onToggleTag(g.key)}
                aria-expanded={!g.hidden}
                title={g.hidden ? "목록을 펴고 지도에 표시합니다" : "목록을 접고 지도에서 감춥니다"}
                className={`flex w-full items-center gap-1.5 rounded px-1 py-1 text-[11px] transition hover:bg-slate-800 ${
                  g.hidden ? "opacity-50" : ""
                }`}
              >
                <span className="w-2.5 text-[9px] text-slate-400">{g.hidden ? "▶" : "▼"}</span>
                <span className="rounded-full px-2 py-0.5 font-medium text-white" style={{ background: g.color }}>
                  {g.label}
                </span>
                <span className="ml-auto text-slate-400">{g.items.length}</span>
              </button>
              {!g.hidden && (
                <ul className="ml-2 space-y-0.5 border-l-2 pl-1.5" style={{ borderColor: g.color }}>
                  {g.items.map((n) => {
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
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
