import { noteTagOf } from "@/lib/noteTags";
import type { NoteTag } from "@/lib/noteTags";

/** 지번 메모의 지도 꼬리표. 색과 글자는 태그(lib/noteTags.ts)를 따른다 */

/** 지도에 띄우는 메모 지번 한 건 */
export type NoteMark = {
  pnu: string;
  jibun: string;
  text: string;
  tag?: NoteTag;
  /** 꼬리표를 앉힐 자리 [lat, lng] — 필지 한가운데 */
  anchor: [number, number];
};

export const NOTE_BADGE_W = 38;
export const NOTE_BADGE_H = 16;

export const noteBadgeHtml = (m: NoteMark) => {
  const { short, color } = noteTagOf(m.tag);
  return (
    `<div style="width:${NOTE_BADGE_W}px;height:${NOTE_BADGE_H}px;line-height:${NOTE_BADGE_H}px;` +
    `border-radius:8px;background:${color};color:#fff;font-size:10px;font-weight:700;` +
    `text-align:center;box-shadow:0 0 0 1.5px #fff,0 1px 3px rgba(0,0,0,.5);cursor:pointer">${short}</div>`
  );
};

/** pnu → 필지 테두리 색 */
export const noteStrokes = (marks: NoteMark[] | null) =>
  new Map((marks ?? []).map((m) => [m.pnu, noteTagOf(m.tag).color]));

/** 지도 꼬리표의 title — 첫 줄만 짧게 */
export const noteTitle = (m: NoteMark) => {
  const first = m.text.split("\n")[0];
  return `논현동 ${m.jibun} ${noteTagOf(m.tag).label} · ${first.length > 60 ? `${first.slice(0, 60)}…` : first}`;
};
