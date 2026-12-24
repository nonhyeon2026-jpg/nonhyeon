import type { NoteTag } from "./noteTags";

export type BuildingInfo = {
  /** 이 필지 위 건물 동 수 */
  count: number;
  /** 그중 주건축물 동 수 (창고 같은 부속건축물 제외) */
  mainCount?: number;
  /** 여러 필지에 걸친 건물을 공유하는 경우 연면적은 이 필지 몫이 아니다 */
  shared: boolean;
  name: string | null;
  /** 건축물대장의 주용도 (단독주택, 제2종근린생활시설 …) */
  usage: string | null;
  /** 다세대주택·다가구주택·아파트 등 세부 유형. 주택이 아니면 null */
  housingType?: string | null;
  /** 대장의 기타용도 문자열 */
  etcPurps?: string | null;
  /** 세대수 (공동주택) */
  households?: number;
  /** 가구수 (다가구주택) */
  families?: number;
  /** 호수 */
  hoCnt?: number;
  /**
   * 구분소유 호수 — 집합건축물(다세대·연립·아파트 등) 동의 호수 합계.
   * 일반건축물(단독·다가구·근생)뿐이면 0 이다. 가구가 여럿이어도 소유자는 1명이기 때문
   */
  collective?: number;
  /**
   * 토지소유정보(호별 소유 변동)로 어림한 소유자. 집합건축물 중 대지권 호 행이 있는 필지만 있다.
   * scripts/import-possession.mjs 가 붙인다
   */
  owners?: PossessionOwners;
  structure?: string | null;
  floors: number;
  basement: number;
  totalArea: number;
  /** 가장 오래된 사용승인일 (YYYYMMDD) */
  approvedAt: string | null;
  vlRat: number | null;
  bcRat: number | null;
};

export type PossessionOwners = {
  /** 대지권이 붙은 호 수 */
  units: number;
  /** 추정 소유자 수. 다른 지번과 같은 건물(sameAs)이면 0 */
  owners: number;
  /** 한 사람 몫으로 묶인 호 수 */
  grouped: number;
  /** whole: 통건물 · partial: 일부 호를 한 사람이 여럿 가짐 · none: 묶인 호 없음 */
  pattern: "whole" | "partial" | "none";
  /** 같은 날 보존등기가 거주지 구분으로 갈림 — 공동건축주 의심, 열람으로 확인할 필지 */
  check: boolean;
  /** 이 건물을 먼저 센 지번 (한 건물이 두 지번에 걸친 경우) */
  sameAs?: string;
  /** 기준월 뒤 실거래가로 확인한, 묶인 호의 매도 (scripts/possession-sold.json) */
  sold?: { sold: number; added: number; period: string; note: string };
  /** 자료 기준월 (YYYY-MM) */
  asOf: string | null;
};

/**
 * 소유 구분. 지도 소유자 표시의 색을 가른다.
 * geunsaeng: 근생(주택 아닌 일반건축물) · house: 단독/다가구 · villa: 다세대(호마다 따로) ·
 * villaWhole: 다세대 통건물 · villaSplit: 다세대 분할소유(한 사람이 여러 호) · unsure: 미확실
 */
export type OwnerKind = "geunsaeng" | "house" | "villa" | "villaWhole" | "villaSplit" | "unsure";

/** 지번 하나의 등기부등본 소유 요약. 이름은 남기지 않는다 */
export type RegistryOwners = {
  kind: OwnerKind;
  /** 소유자 수. 공유 등기는 1명, 한 사람이 가진 여러 등기도 1명 */
  owners: number;
  /** 등기 단위 수 (집합건물이면 호 수, 일반건축물이면 건물 등기 수) */
  units: number;
  /** 그중 등기를 떼어 명의인을 확인한 수 */
  registered: number;
  /** 의향서를 내서 등기 대신 명부 성명으로 가린 수 */
  submitted: number;
  /** 미제출인데 떼지 않은 수 (대단지 아파트 등) — 호마다 1명 */
  unissued: number;
  /** 고유번호·호를 못 찾아 확인하지 못한 수 — 호마다 1명 */
  missing: number;
  /** 여럿이 공유한 등기 수 */
  coOwned: number;
  /** 한 사람이 2개 이상 가진 경우의 보유 수 (큰 순) */
  groups: number[];
  /** 집합건물 등기가 있는지 */
  collective: boolean;
  /** 의향서 통건물 제출("-") */
  whole?: boolean;
  notes?: string[];
  /** 등기 출력일 (YYYY-MM-DD) */
  asOf: string | null;
};

export type ParcelProps = {
  pnu: string;
  jibun: string;
  bonbun: number;
  bubun: number;
  address: string;
  area: number;
  /** 지목 (대, 도로, 공원 …) */
  category: string;
  /** 개별공시지가 (원/㎡). 자료가 없으면 null */
  jiga?: number | null;
  /** VWorld 건물정보(LT_C_BLDGINFO) 를 공간조인해 붙인 값. 건물이 없으면 없음 */
  building?: BuildingInfo;
  /**
   * 용도지역 (제2종일반주거지역 …). 둘 이상에 걸치면 면적이 넓은 쪽.
   * VWorld 용도지역(LT_C_UQ111) 을 공간조인해 붙인다 (scripts/import-zoning.mjs)
   */
  zoning?: string | null;
  /**
   * 땅 소유자 (토지소유정보). 집합건축물이 아닌 필지(일반건축물·빈 땅)에만 붙는다.
   * owners 가 2 이상이면 땅을 여럿이 지분으로 나눠 가진 것이다 (scripts/import-possession.mjs)
   */
  /** public: 땅 전체가 국유지·시도유지·군유지 (scripts/import-possession.mjs) */
  land?: { owners: number; corporate: number; asOf: string | null; public?: boolean };
  /**
   * 등기부등본으로 센 소유자와 소유 구분 (scripts/import-registry.mjs).
   * 있으면 토지소유정보·건축물대장 추정보다 먼저 쓴다
   */
  registry?: RegistryOwners;
  /** 둘 이상의 용도지역에 걸친 필지의 면적 비율 (넓은 순, share 는 0~1) */
  zoningMix?: { name: string; share: number }[];
  /** [lat, lng] */
  centroid: [number, number];
};

export type ParcelFeature = {
  type: "Feature";
  properties: ParcelProps;
  geometry: { type: "Polygon"; coordinates: number[][][] };
};

export type ParcelCollection = {
  type: "FeatureCollection";
  /** 데이터 출처 표기 (헤더에 노출) */
  source?: string;
  features: ParcelFeature[];
};

export type Zone = {
  id: string;
  name: string;
  type: string;
  status: string;
  color: string;
  designatedAt: string;
  note: string;
  /** 이 구역에 포함된 필지의 PNU 목록 */
  parcels: string[];
  /**
   * 총 소유자(토지등소유자) 수. 제출률의 분모로 쓴다.
   * 한 사람이 여러 호를 가진 경우가 있어 건축물대장 호수 합계와는 다르다.
   */
  owners?: number;
};

export type ZoneMutation =
  | { action: "add"; zoneId: string; pnus: string[] }
  | { action: "remove"; zoneId: string; pnus: string[] }
  | { action: "clear"; zoneId: string }
  | { action: "setOwners"; zoneId: string; owners: number };

/** 구역·명부 변경 기록 한 줄 (MongoDB nonhyun.history, lib/history.ts) */
export type HistoryEntry = {
  id: string;
  /** ISO 시각 */
  at: string;
  /** 관리자 아이디. 계정이 하나라 사람을 가리려면 ip·agent 를 함께 본다 */
  user: string;
  ip: string;
  agent: string;
  kind: "zone" | "consent" | "note";
  /** add·remove·clear·setOwners·createZone·deleteZone · consent 는 save·delete · note 는 note·noteDelete */
  action: string;
  zoneId?: string;
  zoneName?: string;
  /** 실제로 들어가거나 빠진 필지 (요청에 있었어도 이미 그 상태였던 필지는 뺀다) */
  pnus?: string[];
  /** 명부 지번, 또는 구역 총 소유자 수처럼 한 값만 바뀐 경우 */
  pnu?: string;
  jibun?: string;
  before?: unknown;
  after?: unknown;
  /** 메모 태그가 바뀌었을 때만 */
  tagBefore?: NoteTag | null;
  tagAfter?: NoteTag | null;
};

/** 지번별 참여의향서 제출 현황. MongoDB nonhyun.consent 컬렉션의 문서 형태다 */
export type ConsentInfo = {
  pnu: string;
  jibun: string;
  /** 명부에 적힌 원래 표기 (건물명이 붙어 있기도 하다) */
  label: string;
  /** 이 필지의 총 호수 */
  total: number;
  /** 참여의향서를 제출한 호수 */
  submitted: number;
  /** 제출한 호 목록. 통건물 제출("-")은 비어 있다 */
  units: string[];
  /** 통건물 소유자가 제출해 전 호가 동의한 필지 */
  wholeBuilding: boolean;
  /** 총 호수를 건축물대장에서 못 구해 제출 호수로 갈음했는지 */
  totalEstimated: boolean;
  /**
   * 한 집합건물이 여러 지번에 걸쳐 있고 건축물대장은 이 지번에만 등재된 경우,
   * 같은 건물이 앉은 나머지 지번들(딸림 지번)의 PNU. 예) 176-2 문서에 176-3.
   * 딸림 지번은 이 문서를 그대로 쓰고 합계에서는 한 번만 센다.
   */
  sharedPnus?: string[];
  /**
   * 한 사람이 함께 낸 호 묶음 (2호 이상만). 명부 한 줄이 "606, 1105호" 이거나 같은 지번에
   * 같은 이름이 두 줄 이상이면 한 묶음이다. 이름은 남기지 않는다 (scripts/merge-consent.mjs).
   * 낸 사람 수는 제출 호수에서 묶음마다 (호 수 − 1)을 뺀 값이다 (lib/consent.ts 의 submitters).
   */
  unitGroups?: string[][];
};

/**
 * 관리자가 화면에서 입력하는 참여의향서 값.
 * pnu·jibun 과 제출 호수는 서버에서 채우거나 다시 계산한다 (lib/consentStore.ts).
 */
export type ConsentInput = {
  label?: string;
  total?: number;
  submitted?: number;
  units?: string[];
  wholeBuilding?: boolean;
  totalEstimated?: boolean;
  sharedPnus?: string[];
  unitGroups?: string[][];
};

export type NoteTagBy = "ai" | "user" | "failed";

/** 지번 메모. MongoDB nonhyun.notes 컬렉션의 문서 형태다 (lib/noteStore.ts) */
export type ParcelNote = {
  pnu: string;
  jibun: string;
  text: string;
  /** 분류 태그. 없으면 기타로 본다 */
  tag?: NoteTag;
  /** ai: laya 자동 분류 · user: 사람이 고름 · failed: 자동 분류를 못 해 기타로 둠 */
  tagBy?: NoteTagBy;
  /** 마지막으로 고친 시각 (ISO) */
  updatedAt: string;
};

/** pnu → 메모 */
export type NoteMap = Record<string, ParcelNote>;
