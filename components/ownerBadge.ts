import { OWNER_TONE_LABEL } from "@/lib/consent";
import type { OwnerBasis, OwnerTone } from "@/lib/consent";

/** 지도에 띄우는 필지별 추정 소유자 한 건 */
export type OwnerMark = OwnerBasis & {
  pnu: string;
  jibun: string;
  /** 표시를 앉힐 자리 [lat, lng] — 필지 한가운데 */
  anchor: [number, number];
};

/** 소유자 수 표시의 높이 (px). 폭은 자릿수에 따라 ownerBadgeWidth 로 정한다 */
export const OWNER_BADGE_H = 18;

/** 지도 마커의 기준점을 가운데 맞추려면 크기를 미리 알아야 한다 */
export const ownerBadgeWidth = (owners: number) => 12 + 6.5 * String(owners).length;

/**
 * 소유 구분별 바탕색. 근생 빨강 · 단독/다가구 노랑 · 다세대 하늘 · 다세대 통건물 남색 ·
 * 다세대 분할소유 보라 · 미확실 주황. 빈 땅과 다른 지번에서 센 필지는 무채색으로 가라앉힌다.
 * 노랑·하늘은 밝아서 숫자를 어두운 글자로 쓴다.
 */
const TONE_BG: Record<OwnerTone, string> = {
  geunsaeng: "#dc2626",
  house: "#facc15",
  villa: "#38bdf8",
  villaWhole: "#1e3a8a",
  villaSplit: "#7c3aed",
  unsure: "#f97316",
  land: "#64748b",
  none: "#1e293b",
};
const DARK_TEXT = new Set<OwnerTone>(["house", "villa"]);

/** 바탕색 위 글자색 */
export const ownerToneText = (tone: OwnerTone) => (DARK_TEXT.has(tone) ? "#0f172a" : "#fff");

/** 범례에서도 같은 색을 쓴다 */
export const OWNER_TONE_LEGEND: { tone: OwnerTone; label: string; color: string }[] = (
  ["geunsaeng", "house", "villa", "villaWhole", "villaSplit", "unsure", "land", "none"] as OwnerTone[]
).map((tone) => ({ tone, label: OWNER_TONE_LABEL[tone], color: TONE_BG[tone] }));

/**
 * 필지의 추정 소유자 수를 띄우는 작은 알약.
 * 네이버 마커와 Leaflet divIcon 이 모두 HTML 문자열을 받아 같은 모양을 쓴다.
 */
export function ownerBadgeHtml(owners: number, tone: OwnerTone): string {
  const w = ownerBadgeWidth(owners);
  return (
    `<div style="box-sizing:border-box;width:${w}px;height:${OWNER_BADGE_H}px;` +
    `border-radius:${OWNER_BADGE_H / 2}px;background:${TONE_BG[tone]};` +
    `border:1.5px solid rgba(255,255,255,.85);` +
    `box-shadow:0 1px 3px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;` +
    `cursor:pointer;color:${ownerToneText(tone)};font:700 10.5px/1 Pretendard,system-ui,sans-serif;` +
    `letter-spacing:-.02em;white-space:nowrap;user-select:none">${owners}</div>`
  );
}
