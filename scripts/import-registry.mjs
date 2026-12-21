/**
 * 등기부등본 정리본(xlsx) → data/parcels.json 의 registry (지번별 등기 소유자 수와 소유 구분).
 *
 *   npm run import:registry                                   # 등기부등본_정리본_최종.xlsx
 *   npm run import:registry -- <정리본.xlsx> [<의향서 명부.xlsx>]
 *
 * 정리본에서 쓰는 시트
 *   모두       — 지번별 등기 목록(토지·건물·집합건물). 호마다 의향서 제출 여부와 발급 여부가 있다
 *   등기부등본 — 발급한 등기의 현재 명의인 (scripts/iros-owners.mjs 결과). 한 등기에 공유자면 여러 줄
 *
 * 소유자 세기 (도시정비법의 토지등소유자 셈과 같은 방향)
 *   - 한 등기(한 호·한 건물)를 여럿이 공유하면 1명이다.
 *   - 한 사람(같은 이름·같은 생년월일)이 여러 등기를 단독으로 가지면 1명이다.
 *   - 의향서를 내서 등기를 떼지 않은 호는 명부의 성명으로 사람을 가린다. 명부 성명이 등기 명의인과
 *     같으면 같은 사람으로 본다 (동명이인은 가릴 수 없다).
 *   - 발급하지 않은 미제출 호(대단지 아파트 등 발급필요 N)는 호마다 1명으로 둔다.
 *
 * 소유 구분 (지도의 소유자 표시 색)
 *   근생 · 단독/다가구 — 일반건축물(건물 등기). 건축물대장 주용도가 주택이면 단독/다가구, 아니면 근생
 *   다세대             — 집합건물, 호마다 주인이 다르다
 *   다세대 통건물      — 집합건물, 한 사람(한 공유 묶음)이 전 호를 가졌다. 의향서 통건물 제출 포함
 *   다세대 분할소유    — 집합건물, 한 사람이 여러 호를 가졌지만 전부는 아니다
 *   미확실             — 고유번호를 못 찾았거나 호를 확인하지 못한 미제출 등기가 남아 있다
 *
 * 정리본의 호 표기가 어긋나 두 번 세거나 빠진 호는 scripts/registry-fixes.json 으로 바로잡는다.
 *
 * 이름·생년월일·주소는 parcels.json 에 남기지 않는다 (개인정보). 숫자와 호 묶음 크기만 쓴다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readNamedSheet, readRoster } from "./roster.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PARCELS_PATH = resolve(ROOT, "data/parcels.json");
const BOOK = resolve(ROOT, process.argv[2] ?? "등기부등본_정리본_최종.xlsx");
const ROSTER = resolve(ROOT, process.argv[3] ?? "의향서 제출 최신본.xlsx");

const parcels = JSON.parse(readFileSync(PARCELS_PATH, "utf8"));
const pnuOf = new Map(parcels.features.map((f) => [f.properties.jibun, f.properties.pnu]));

const list = readNamedSheet(BOOK, "모두").filter((r) => r.지번 && r.등기종류 && r.등기종류 !== "토지");
const regRows = readNamedSheet(BOOK, "등기부등본").filter((r) => r.고유번호 && r.등기명의인);
const roster = readRoster(ROSTER);
const fixes = JSON.parse(readFileSync(resolve(ROOT, "scripts/registry-fixes.json"), "utf8"));

const clean = (s) => s.replace(/\s/g, "");
/** 사람 열쇠: 이름 + 등록번호 앞 6자리(생년월일·법인번호 앞자리) */
const personKey = (r) => `${clean(r.등기명의인)}|${(r.등록번호 || "").slice(0, 6)}`;
/** "2026년 11월 24일 오후 1시39분11초" → "2026-11-24" */
const printedDate = (s) => {
  const m = s.match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일/);
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : null;
};

/* ---------------------------- 등기 한 건 = 명의인 묶음 ---------------------------- */

/** 고유번호 → { jibun, kind, ho, people: Set<personKey>, names: Set<이름>, flags, printed } */
const deeds = new Map();
for (const r of regRows) {
  let d = deeds.get(r.고유번호);
  if (!d) {
    d = { jibun: r.지번, kind: r.등기종류, ho: r.동호, people: new Set(), names: new Set(), cut: false, printed: null };
    deeds.set(r.고유번호, d);
  }
  d.people.add(personKey(r));
  d.names.add(clean(r.등기명의인));
  if (/잘렸을 수 있음/.test(r.비고)) d.cut = true;
  const p = printedDate(r.출력일시 || "");
  if (p && (!d.printed || p > d.printed)) d.printed = p;
}

/* ---------------------------- 지번별 호 목록 ---------------------------- */

/**
 * 지번 → { units: [{ kind, ho, status, deed, missing }], placeholders, whole }
 *   status  — 제출 · 통건물 · 미제출
 *   deed    — 발급한 등기 (없으면 null)
 *   missing — 미제출인데 고유번호를 못 찾아 등기를 떼지 못한 호.
 *             고유번호가 있는데 안 뗀 호(대단지 아파트 등)는 호마다 1명으로 보고 missing 이 아니다
 */
const byJibun = new Map();
const entry = (jibun) => {
  if (!byJibun.has(jibun)) byJibun.set(jibun, { units: [], placeholders: 0, whole: false, seen: new Set() });
  return byJibun.get(jibun);
};
const statusOf = (s) => (/통건물/.test(s) ? "통건물" : /^제출/.test(s) || /일부 제출/.test(s) ? "제출" : "미제출");

/** 보정표에 적었는데 정리본에서 못 찾은 것 — 정리본이 바뀌었으면 보정표도 고쳐야 한다 */
const staleFixes = [];
/** 지번 → 명부 표기 줄 대신 제출로 바꿀 등기의 호 */
const sameTargets = new Map();
const skipRow = new Set();
for (const [jibun, fix] of Object.entries(fixes)) {
  if (jibun.startsWith("_")) continue;
  const rows = list.filter((r) => r.지번 === jibun);
  // 고유번호가 있는 줄은 실제 등기라 빼지 않는다
  const loose = (ho) => {
    const row = rows.find((r) => r.동호 === ho && !r.고유번호);
    if (!row) staleFixes.push(`${jibun} ${ho}`);
    return row;
  };
  for (const ho of fix.drop ?? []) {
    const row = loose(ho);
    if (row) skipRow.add(row);
  }
  for (const [from, to] of Object.entries(fix.same ?? {})) {
    const row = loose(from);
    const target = rows.find((r) => r.동호 === to && r.고유번호);
    if (!target) staleFixes.push(`${jibun} ${to}`);
    if (!row || !target) continue;
    skipRow.add(row);
    if (!sameTargets.has(jibun)) sameTargets.set(jibun, new Set());
    sameTargets.get(jibun).add(to);
  }
  if (fix.add && !rows.some((r) => /^\(호 미확인 \d+개\)$/.test(r.동호))) {
    staleFixes.push(`${jibun} (호 미확인)`);
    delete fix.add;
  }
}

for (const r of list) {
  if (skipRow.has(r)) continue;
  if (/중복 행 추정/.test(r.매칭)) continue;
  const e = entry(r.지번);
  const status = sameTargets.get(r.지번)?.has(r.동호) && r.고유번호 ? "제출" : statusOf(r.의향서);
  if (status === "통건물") e.whole = true;
  const ph = r.동호.match(/^\(호 미확인 (\d+)개\)$/);
  if (ph && fixes[r.지번]?.add) {
    for (const ho of fixes[r.지번].add) {
      e.units.push({ kind: r.등기종류, ho, status: "제출", deed: null, missing: false });
    }
    continue;
  }
  if (ph) {
    // 정리본이 호를 확인하지 못한 등기. 발급한 등기 중 목록에 없던 것이 이 자리를 채운다
    if (status === "미제출") e.placeholders += Number(ph[1]);
    // 통건물이면 호 이름을 몰라도 한 사람 것이라 호수에만 더한다 (138-10: 17호가 아니라 21호).
    // 확인한 등기가 하나도 없는 지번(170-22)은 등기로 세지 않는다
    if (status === "통건물" && e.units.length) {
      for (let n = 0; n < Number(ph[1]); n++) {
        e.units.push({ kind: r.등기종류, ho: r.동호, status, deed: null, missing: false });
      }
    }
    continue;
  }
  const deed = r.고유번호 && deeds.has(r.고유번호) ? r.고유번호 : null;
  if (deed) {
    if (e.seen.has(deed)) continue;
    e.seen.add(deed);
  }
  e.units.push({
    kind: r.등기종류,
    ho: r.동호,
    status,
    deed,
    missing: !deed && status === "미제출" && (!r.고유번호 || /고유번호 못 찾음/.test(r.매칭)),
  });
}
// 목록에 없던 발급 등기(호 미확인 자리를 채운 것)를 더한다
for (const [pin, d] of deeds) {
  const e = entry(d.jibun);
  if (e.seen.has(pin)) continue;
  e.seen.add(pin);
  e.units.push({ kind: d.kind, ho: d.ho, status: "미제출", deed: pin, missing: false, extra: true });
}

/* ---------------------------- 지번별 소유자 세기 ---------------------------- */

const isHouse = (b) => /주택/.test(`${b?.housingType ?? ""} ${b?.usage ?? ""}`);

/** 작은 union-find: 같은 사람으로 이어진 열쇠를 하나로 묶는다 */
function groups() {
  const parent = new Map();
  const find = (x) => {
    if (!parent.has(x)) parent.set(x, x);
    let r = x;
    while (parent.get(r) !== r) r = parent.get(r);
    parent.set(x, r);
    return r;
  };
  return { find, union: (a, b) => parent.set(find(a), find(b)) };
}

function summarize(jibun, e, props) {
  const collective = e.units.some((u) => u.kind === "집합건물");
  const units = e.units.filter((u) => (collective ? u.kind === "집합건물" : true));
  const r = roster.get(jibun);
  const notes = [];

  /*
   * 소유 단위(owner)를 호마다 정한다.
   *   등기 있는 호 — 명의인이 한 명이면 그 사람, 공유면 "공유 묶음" 하나
   *   제출 호      — 명부에서 그 호를 낸 사람 (성명). 못 찾으면 호마다 따로
   *   그 밖        — 호마다 따로
   */
  const holder = [];
  const uf = groups();
  const nameToKeys = new Map(); // 명부 성명 ↔ 등기 단독 명의인 열쇠
  let coOwned = 0;
  units.forEach((u, i) => {
    const d = u.deed && deeds.get(u.deed);
    if (d) {
      if (d.people.size > 1) coOwned++;
      const key = d.people.size === 1 ? `p:${[...d.people][0]}` : `g:${[...d.people].sort().join("+")}`;
      holder[i] = key;
      if (d.people.size === 1) {
        const name = [...d.names][0];
        if (!nameToKeys.has(name)) nameToKeys.set(name, []);
        nameToKeys.get(name).push(key);
      }
    } else holder[i] = `u:${i}`;
  });

  // 명부: 제출 호를 낸 사람으로 묶는다. 같은 이름의 등기 명의인과도 잇는다
  if (r && !e.whole) {
    const pending = units.map((u, i) => (!u.deed && u.status === "제출" ? i : -1)).filter((i) => i >= 0);
    r.people.forEach((hos, k) => {
      const name = r.names[k];
      const pkey = name ? `n:${name}` : `r:${k}`;
      // 이 사람이 낸 호 수만큼 제출 호 자리를 차지한다 (호 표기가 정리본과 달라도 수는 맞는다)
      for (let n = 0; n < new Set(hos).size && pending.length; n++) holder[pending.shift()] = pkey;
      for (const key of nameToKeys.get(name) ?? []) uf.union(pkey, key);
    });
  }

  if (e.whole) {
    // 의향서 통건물 제출: 한 사람이 다 가졌다. 등기 명의인도 그 한 사람으로 본다
    units.forEach((_, i) => (holder[i] = "whole"));
  }

  const count = new Map();
  for (const h of holder) {
    const root = uf.find(h);
    count.set(root, (count.get(root) ?? 0) + 1);
  }
  const owners = count.size;
  const sizes = [...count.values()].sort((a, b) => b - a);
  const multi = sizes.filter((n) => n > 1);

  // 호 미확인 자리 중 발급 등기로 채우지 못한 것은 호 목록에 없으므로 사람 수에 따로 더한다
  const unfilled = e.whole ? 0 : Math.max(0, e.placeholders - units.filter((u) => u.extra).length);
  const missing = units.filter((u) => u.missing).length + unfilled;
  const unissued = units.filter((u) => !u.deed && u.status === "미제출" && !u.missing).length;
  const submitted = units.filter((u) => !u.deed && u.status !== "미제출").length;
  const registered = units.filter((u) => u.deed).length;
  const cut = units.some((u) => u.deed && deeds.get(u.deed).cut);

  let kind;
  if (!collective) {
    kind = isHouse(props?.building) ? "house" : "geunsaeng";
  } else if (e.whole || (owners === 1 && units.length > 1)) {
    kind = "villaWhole";
  } else if (multi.length) {
    kind = "villaSplit";
  } else {
    kind = "villa";
  }
  if (missing) {
    notes.push(`등기를 찾지 못한 미제출 호 ${missing}개 — 호마다 1명으로 두었습니다`);
    kind = "unsure";
  }
  if (cut && collective && units.length > 1) {
    notes.push("명의인 이름이 칸 폭에서 잘렸을 수 있는 등기가 있습니다 — 원문 확인");
    kind = "unsure";
  }
  if (registered === 0 && !e.whole && !submitted) kind = "unsure";

  const printed = units.map((u) => u.deed && deeds.get(u.deed).printed).filter(Boolean).sort();
  return {
    kind,
    owners: Math.max(owners + unfilled, units.length ? 1 : 0),
    units: units.length + unfilled,
    registered,
    submitted,
    unissued,
    missing,
    coOwned,
    groups: multi,
    collective,
    ...(e.whole && { whole: true }),
    ...(notes.length && { notes }),
    asOf: printed.at(-1) ?? null,
  };
}

/* ---------------------------- 병합 ---------------------------- */

const propsOf = new Map(parcels.features.map((f) => [f.properties.pnu, f.properties]));
for (const f of parcels.features) delete f.properties.registry;

const stat = new Map();
const unmatched = [];
let merged = 0;
for (const [jibun, e] of byJibun) {
  const pnu = pnuOf.get(jibun);
  if (!pnu) {
    unmatched.push(jibun);
    continue;
  }
  if (!e.units.length) continue;
  const props = propsOf.get(pnu);
  props.registry = summarize(jibun, e, props);
  merged++;
  const s = stat.get(props.registry.kind) ?? { parcels: 0, owners: 0 };
  s.parcels++;
  s.owners += props.registry.owners;
  stat.set(props.registry.kind, s);
}

writeFileSync(PARCELS_PATH, JSON.stringify(parcels));
console.log(`등기 ${deeds.size}건 · 지번 ${byJibun.size}개 → parcels.json ${merged}필지에 registry 병합`);
for (const [k, s] of stat) console.log(`  ${k.padEnd(10)} ${String(s.parcels).padStart(4)}필지 ${String(s.owners).padStart(5)}명`);
if (unmatched.length) console.log(`  parcels.json 에 없는 지번 ${unmatched.length}개: ${unmatched.join(", ")}`);
if (staleFixes.length) console.log(`! 보정표(registry-fixes.json)와 정리본이 어긋남: ${staleFixes.join(", ")}`);
// 등기 호수와 대장 표제부의 호수(세대+호)가 다르면 호를 두 번 셌거나 빠뜨렸을 수 있다
const differ = parcels.features
  .map((f) => f.properties)
  .filter((p) => p.registry?.collective && p.building?.collective && p.registry.units !== p.building.collective)
  .map((p) => `${p.jibun}(등기 ${p.registry.units}·대장 ${p.building.collective})`);
if (differ.length) console.log(`! 등기와 건축물대장의 호수가 다른 지번 ${differ.length}개: ${differ.join(", ")}`);
