"use client";

import { consentColor, isSharedInto, liveGroups, summarizeZone } from "@/lib/consent";
import type { ConsentMap } from "@/lib/consent";
import type { NoteMap, ParcelProps, Zone } from "@/lib/types";
import { zoningText } from "@/lib/zoning";
import NoteCard from "./NoteCard";
import type { NoteSave } from "./NoteCard";
import OwnerReason from "./OwnerReason";

/**
 * 주택 유형 한 글자 표시. 현장에서 가장 자주 가르는 세 유형만 둔다.
 * Tailwind 가 클래스를 찾을 수 있게 색 클래스는 문자열 그대로 적는다.
 */
const HOUSING_BADGE: Record<string, { label: string; className: string }> = {
  단독주택: { label: "단", className: "bg-sky-500/20 text-sky-300 ring-sky-400/70" },
  다가구주택: { label: "다", className: "bg-amber-500/20 text-amber-300 ring-amber-400/70" },
  다세대주택: { label: "세", className: "bg-violet-500/20 text-violet-300 ring-violet-400/70" },
};

/**
 * 모바일에서 필지를 골랐을 때 지도 아래에 뜨는 간략 정보.
 * 오른쪽 패널은 좁은 화면에서 지도를 다 덮어버려 숨기고, 꼭 필요한 것만 여기 담는다.
 */
export default function ParcelBrief({
  selected,
  propsOf,
  zoneOf,
  consent,
  notes,
  busy,
  onSaveNote,
  onClear,
}: {
  selected: Set<string>;
  propsOf: Map<string, ParcelProps>;
  zoneOf: Map<string, Zone>;
  consent: ConsentMap;
  notes: NoteMap;
  busy: boolean;
  onSaveNote: NoteSave;
  onClear: () => void;
}) {
  const list = [...selected].map((p) => propsOf.get(p)).filter(Boolean) as ParcelProps[];
  if (!list.length) return null;

  // 선택 영역 카드와 같은 분모를 쓴다 — 한 화면에 두 가지 제출률이 뜨면 안 된다
  const s = summarizeZone([...selected], propsOf, consent);
  const only = list.length === 1 ? list[0] : null;
  const c = only ? consent[only.pnu] : undefined;
  const ratio = c ? Math.round((c.submitted / c.total) * 100) : null;
  const housingType = only?.building?.housingType;
  const badge = housingType ? HOUSING_BADGE[housingType] : undefined;

  return (
    <div className="pointer-events-auto w-[min(92vw,360px)] rounded-xl border border-slate-700 bg-slate-900/95 px-3 py-2.5 text-left shadow-xl backdrop-blur">
      <div className="flex items-center gap-2">
        {badge && (
          <span
            role="img"
            title={housingType!}
            aria-label={housingType!}
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-1 ${badge.className}`}
          >
            {badge.label}
          </span>
        )}
        <span className="truncate text-sm font-semibold text-slate-100">
          {only ? `논현동 ${only.jibun}` : `${list.length}필지 선택`}
        </span>
        <span className="ml-auto shrink-0 text-[11px] text-slate-500">
          {only ? (zoneOf.get(only.pnu)?.name ?? "구역 미지정") : `${s.parcels}필지 명부 등록`}
        </span>
        <button
          onClick={onClear}
          aria-label="선택 해제"
          className="shrink-0 rounded px-1.5 text-slate-500 transition hover:text-slate-200"
        >
          ✕
        </button>
      </div>

      <div className="mt-1 text-[11px] text-slate-400">
        {only ? (
          <>
            {only.category} · {only.area.toLocaleString()}㎡
            {only.building?.housingType && ` · ${only.building.housingType}`}
            {zoningText(only) && ` · ${zoningText(only)}`}
          </>
        ) : (
          <>합계 {list.reduce((sum, p) => sum + p.area, 0).toLocaleString()}㎡</>
        )}
      </div>

      {only &&
        (c ? (
          <>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="text-[11px] text-slate-400">참여의향서</span>
              <span className="text-sm font-semibold" style={{ color: consentColor(ratio!) }}>
                {c.submitted}/{c.total}호
              </span>
              <span className="text-[11px] text-slate-500">{ratio}%</span>
              {isSharedInto(only.pnu, c) ? (
                <span className="ml-auto text-[10px] text-amber-300/80">
                  논현동 {c.jibun}와 한 건물
                </span>
              ) : (
                c.wholeBuilding &&
                c.units.length > 0 && (
                  <span className="ml-auto text-[10px] text-slate-500">통건물 제출</span>
                )
              )}
            </div>
            {/* 제출한 호 목록. 호가 많은 집합건물도 지도를 덮지 않게 높이를 묶고 안에서 스크롤한다 */}
            {c.units.length > 0 ? (
              <div className="thin-scroll mt-1.5 flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                {c.units.map((u, i) => (
                  <span
                    key={`${u}-${i}`}
                    className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] text-emerald-300"
                  >
                    {u}
                  </span>
                ))}
              </div>
            ) : (
              <div className="mt-1 text-[10px] text-slate-500">
                {c.wholeBuilding ? "통건물 소유자 제출 (전 호 동의)" : "호 구분 없음"}
              </div>
            )}
            {!c.wholeBuilding && liveGroups(c.units, c.unitGroups).length > 0 && (
              <div className="mt-1 text-[10px] text-slate-500">
                한 사람이 함께 낸 호:{" "}
                {liveGroups(c.units, c.unitGroups)
                  .map((g) => g.join("·"))
                  .join(", ")}
              </div>
            )}
          </>
        ) : (
          <div className="mt-1.5 text-[11px] text-slate-500">참여의향서 제출 없음</div>
        ))}
      {only && (
        <OwnerReason
          pnu={only.pnu}
          propsOf={propsOf}
          consent={consent}
          zone={zoneOf.get(only.pnu)}
        />
      )}
      {only && (
        <NoteCard
          key={only.pnu}
          parcel={only}
          note={notes[only.pnu]}
          busy={busy}
          onSave={onSaveNote}
        />
      )}
      {!only && s.total > 0 && (
        <div className="mt-1.5 flex items-center gap-2">
          <span className="text-[11px] text-slate-400">참여의향서</span>
          <span className="text-sm font-semibold" style={{ color: consentColor(s.ratio) }}>
            {s.submitted}/{s.total}호
          </span>
          <span className="text-[11px] text-slate-500">{s.ratio}%</span>
        </div>
      )}
    </div>
  );
}
