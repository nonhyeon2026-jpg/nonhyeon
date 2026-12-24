/**
 * 메모 태그. 한 메모에 하나씩 붙고 지도 꼬리표·테두리와 목록 묶음의 색을 가른다.
 * 서버와 화면이 함께 쓴다. 새 글의 자동 분류는 lib/noteClassify.ts.
 */
export type NoteTag = "agency" | "resident" | "consent" | "contact" | "parcel" | "etc";

/** 목록에 묶어 보이는 순서대로. short 는 지도 꼬리표 글자. 흰 글자가 읽히게 진한 색만 쓴다 */
export const NOTE_TAGS: { key: NoteTag; label: string; short: string; color: string }[] = [
  { key: "agency", label: "부동산 매물", short: "매물", color: "#db2777" },
  { key: "resident", label: "실거주·소유", short: "거주", color: "#0e7490" },
  { key: "consent", label: "동의", short: "동의", color: "#4338ca" },
  { key: "contact", label: "연락처", short: "연락처", color: "#854d0e" },
  { key: "parcel", label: "지번 특징", short: "특징", color: "#c2410c" },
  { key: "etc", label: "기타", short: "기타", color: "#64748b" },
];

const BY_KEY = new Map(NOTE_TAGS.map((t) => [t.key, t]));

export const isNoteTag = (v: unknown): v is NoteTag => BY_KEY.has(v as NoteTag);

/** 태그가 없는 메모(분류 전)는 기타로 본다 */
export const noteTagOf = (tag: NoteTag | undefined) => BY_KEY.get(tag ?? "etc") ?? BY_KEY.get("etc")!;
