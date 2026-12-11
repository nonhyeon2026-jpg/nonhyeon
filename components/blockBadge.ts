import type { BlockConsent } from "@/lib/blocks";

/** 블록 동의율 표시의 크기 (px). 지도 마커의 기준점을 가운데 맞추려면 고정 크기여야 한다 */
const ROW_H = 20;
const ROW_GAP = 2;
export const BLOCK_BADGE_W = 48;

/**
 * 소유자가 있는 블록 중 동의율이 이 값(%) 미만인 곳은 회청색 윤곽으로 표시한다.
 */
export const LOW_OWNER_RATIO = 20;
export const LOW_BLOCK_STROKE = "#475569";
export const LOW_BLOCK_FILL_OPACITY = 0.06;
export const LOW_BLOCK_WEIGHT = 2;
export const isLowBlock = (b: BlockConsent) => b.owners > 0 && b.ownerRatio < LOW_OWNER_RATIO;
/** 고른 줄 수에 따른 표시 높이 */
export const blockBadgeH = (rows: number) => ROW_H * rows + ROW_GAP * Math.max(0, rows - 1);

/**
 * 세 줄의 색과 막대 기준. 줄마다 색을 고정해 무슨 숫자인지 가르고,
 * 상자 안을 막대처럼 채워 수치가 높은지 낮은지를 드러낸다 — full 에 닿으면 꽉 찬다.
 * 동의율은 사업 요건(면적 1/2, 소유자 2/3)을, 동의자 수는 블록 최대치에 가까운 30명을 기준으로 삼는다.
 */
export const BLOCK_BADGE_ROWS = [
  { key: "area", label: "면적 동의율", button: "면적동의%", color: "#2e6b53", full: 50, fullText: "1/2" },
  { key: "owner", label: "소유자 동의율", button: "소유동의%", color: "#254b70", full: 200 / 3, fullText: "2/3" },
  { key: "people", label: "동의자 수", button: "동의자수", color: "#8b5128", full: 30, fullText: "30명" },
] as const;

export type BlockRowKey = (typeof BLOCK_BADGE_ROWS)[number]["key"];
export const BLOCK_ROW_KEYS: BlockRowKey[] = BLOCK_BADGE_ROWS.map((r) => r.key);

/** 상자를 기준 대비 수치만큼 줄 색으로 채운다. */
function barBg(color: string, t: number): string {
  const p = Math.round(Math.max(0, Math.min(1, t)) * 100);
  return `linear-gradient(90deg,${color} 0 ${p}%,#1e293b ${p}% 100%)`;
}

const pctText = (r: number) => (Number.isInteger(r) ? `${r}%` : `${r.toFixed(1)}%`);

/**
 * 블록의 면적 동의율·소유자 동의율·동의자 수를 줄마다 띄우는 표시 (위에서부터 차례로).
 * 블록별 버튼 아래의 단추로 고른 줄(rows)만 보여준다.
 * 줄마다 색을 달리하고 상자를 수치만큼 채워 높낮이를 보여준다.
 *
 * 네이버 마커와 Leaflet divIcon 이 모두 HTML 문자열을 받아 같은 모양을 쓴다.
 * 필지 색 위에서도 읽히도록 흰 테두리를 쓴다.
 * 동의율은 요건 경계(1/2, 2/3)가 딱 정해져 있어 소수점 한 자리까지 그대로 보여준다.
 */
export function blockBadgeHtml(
  b: Pick<BlockConsent, "areaRatio" | "ownerRatio" | "people">,
  show: readonly BlockRowKey[] = BLOCK_ROW_KEYS,
): string {
  const values = { area: b.areaRatio, owner: b.ownerRatio, people: b.people };
  const picked = BLOCK_BADGE_ROWS.filter((r) => show.includes(r.key));
  const rows = picked.map((r) => {
    const v = values[r.key];
    const text = r.key === "people" ? `${v.toLocaleString()}명` : pctText(v);
    return (
      `<div style="box-sizing:border-box;height:${ROW_H}px;border-radius:5px;` +
      `background:${barBg(r.color, v / r.full)};border:1px solid #fff;color:#fff;` +
      `box-shadow:0 0 0 1px rgba(15,23,42,.35),0 1px 2px rgba(15,23,42,.16);` +
      `display:flex;align-items:center;justify-content:center;` +
      `font-size:12px;font-weight:750">${text}</div>`
    );
  }).join("");
  return (
    `<div style="box-sizing:border-box;width:${BLOCK_BADGE_W}px;height:${blockBadgeH(picked.length)}px;` +
    `display:flex;flex-direction:column;gap:${ROW_GAP}px;line-height:1;` +
    `cursor:pointer;font-family:Pretendard,system-ui,sans-serif;` +
    `font-variant-numeric:tabular-nums;white-space:nowrap;user-select:none">` +
    rows +
    `</div>`
  );
}
