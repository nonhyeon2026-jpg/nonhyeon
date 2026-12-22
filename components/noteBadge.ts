/**
 * 지번 메모 표시의 색과 지도 꼬리표.
 * 분홍은 제출률(빨강·연두·초록), 1·2·3종(파랑·빨강·주황), 구역 밖(보라), 소유자 색 어디에도 없는 색이다.
 */
export const NOTE_COLOR = "#ec4899";

/** 지도에 띄우는 메모 지번 한 건 */
export type NoteMark = {
  pnu: string;
  jibun: string;
  text: string;
  /** 꼬리표를 앉힐 자리 [lat, lng] — 필지 한가운데 */
  anchor: [number, number];
};

export const NOTE_BADGE_W = 30;
export const NOTE_BADGE_H = 16;

export const noteBadgeHtml = () =>
  `<div style="width:${NOTE_BADGE_W}px;height:${NOTE_BADGE_H}px;line-height:${NOTE_BADGE_H}px;` +
  `border-radius:8px;background:${NOTE_COLOR};color:#fff;font-size:10px;font-weight:700;` +
  `text-align:center;box-shadow:0 0 0 1.5px #fff,0 1px 3px rgba(0,0,0,.5);cursor:pointer">메모</div>`;

/** 지도 꼬리표의 title — 첫 줄만 짧게 */
export const noteTitle = (m: NoteMark) => {
  const first = m.text.split("\n")[0];
  return `논현동 ${m.jibun} 메모 · ${first.length > 60 ? `${first.slice(0, 60)}…` : first}`;
};
