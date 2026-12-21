/**
 * 필지의 총 호수. import-consent.mjs 와 merge-consent.mjs 가 같이 쓴다.
 * 관리자 화면의 기본값(lib/consent.ts 의 defaultTotalUnits)과 같은 순서로 고른다.
 *
 *   1. 등기부등본의 집합건물 호수 (확인 못 한 호가 없을 때)
 *   2. 건축물대장 전유부 호수
 *   3. 건축물대장 표제부의 호수·세대수·가구수 중 큰 값 (동별 합)
 *
 * 표제부를 먼저 쓰면 안 된다. 세대수에는 주택만 들어 있어, 근린생활시설이 섞인 다세대의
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
