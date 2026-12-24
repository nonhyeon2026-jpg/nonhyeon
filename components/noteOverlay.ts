import type { ReactNode } from "react";

/**
 * 메모 상자를 지도 위 좌표에 붙이는 틀. 두 지도(네이버·Leaflet)가 표식의 내용으로 outer 를 넣고,
 * React 는 inner 에 포털로 상자를 그린다.
 */
export type NoteOverlay = {
  pnu: string;
  /** 필지 한가운데 [lat, lng] — 꼬리표와 같은 자리 */
  anchor: [number, number];
  editing: boolean;
  node: ReactNode;
};

export type NoteHost = { outer: HTMLDivElement; inner: HTMLDivElement };

/** 꼬리표 아래 끝이 필지 한가운데보다 10px 위라, 상자는 그 바로 밑에서 시작한다 */
const BOX_TOP = -6;

export function createNoteHost(): NoteHost {
  const outer = document.createElement("div");
  const inner = document.createElement("div");
  outer.style.cssText =
    `position:absolute;left:0;top:${BOX_TOP}px;width:min(260px,78vw);transform:translateX(-50%);` +
    "pointer-events:auto;cursor:auto;user-select:text;-webkit-user-select:text;touch-action:auto";
  outer.appendChild(inner);
  // 상자 안의 누름·스크롤·글쇠가 지도까지 가서 끌기·확대·필지 선택이 되지 않게 한다.
  // 떼는 쪽(mouseup 등)은 막지 않는다 — 지도를 끌다가 상자 위에서 놓으면 끌기가 안 끝난다
  for (const type of ["mousedown", "pointerdown", "touchstart", "click", "dblclick", "contextmenu", "wheel", "keydown", "keypress"])
    outer.addEventListener(type, (e) => e.stopPropagation());
  return { outer, inner };
}

/**
 * 상자가 다 보이려면 지도를 얼마나 옮겨야 하는지 [x, y] (px).
 * 지도를 덮는 카드는 data-note-avoid 에 어느 쪽을 덮는지 적어 둔다.
 */
export function noteBoxShift(host: NoteHost, map: HTMLElement): [number, number] {
  const GAP = 10;
  /** 상자 위에 꼬리표도 보이게 남길 높이 */
  const BADGE = 24;
  /** 왼쪽 위 확대·축소, 내 위치 단추가 덮는 너비 */
  const CONTROLS = 34;
  const box = host.outer.getBoundingClientRect();
  if (!box.width) return [0, 0];
  const area = map.getBoundingClientRect();
  let { right, top, bottom } = area;
  const left = area.left + CONTROLS;
  for (const el of document.querySelectorAll<HTMLElement>("[data-note-avoid]")) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (el.dataset.noteAvoid === "right") right = Math.min(right, r.left);
    if (el.dataset.noteAvoid === "top") top = Math.max(top, r.bottom);
    if (el.dataset.noteAvoid === "bottom") bottom = Math.min(bottom, r.top);
  }
  // 자리가 모자라면 왼쪽·위쪽을 먼저 살린다 (닫기 단추가 위에 있다)
  const x = Math.min(Math.max(0, box.right + GAP - right), box.left - GAP - left);
  const y = Math.min(Math.max(0, box.bottom + GAP - bottom), box.top - BADGE - GAP - top);
  return [Math.round(x), Math.round(y)];
}
