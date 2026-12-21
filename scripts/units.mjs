/**
 * 필지의 총 호수. import-consent.mjs 와 merge-consent.mjs 가 같이 쓴다.
 * 관리자 화면의 기본값(lib/consent.ts 의 defaultTotalUnits)과 같은 순서로 고른다.
 *
 *   1. 등기부등본의 집합건물 호수 (확인 못 한 호가 없을 때)
 *   2. 건축물대장 표제부의 집합건축물 호수 — 세대수(주거)와 호수(근생 등)를 합친 값 (import-bldrgst.mjs 의 collective)
 *   3. 건축물대장 표제부의 호수·세대수·가구수 중 큰 값 (동별 합)
 *
 * 대장을 먼저 쓰면 안 된다. 근린생활시설 호가 대장의 세대수·호수에서 빠진 다세대가 있어
 * 총 호수가 적게 나온다 (194-3: 등기 6호인데 3세대라 3/3호로 보였다).
 */
export function totalUnits(props, records) {
  const r = props?.registry;
  if (r?.collective && r.units && !r.missing) return r.units;
  if (props?.building?.collective) return props.building.collective;
  if (!records?.length) return null;
  let total = 0;
  for (const rec of records) {
    const units = Math.max(Number(rec.hoCnt) || 0, Number(rec.hhldCnt) || 0, Number(rec.fmlyCnt) || 0);
    total += units || 1; // 대장에 호/세대/가구가 0 이면 동 자체를 1호로 본다
  }
  return total;
}
