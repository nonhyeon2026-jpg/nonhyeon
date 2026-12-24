"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { MapContainer, Marker, Polygon, TileLayer, Tooltip, useMap } from "react-leaflet";
import { divIcon } from "leaflet";
import type { LatLngExpression } from "leaflet";
import type { BlockConsent } from "@/lib/blocks";
import { blockBadgeH, blockBadgeHtml, BLOCK_BADGE_W, isLowBlock, LOW_BLOCK_FILL_OPACITY, LOW_BLOCK_STROKE, LOW_BLOCK_WEIGHT } from "./blockBadge";
import type { BlockRowKey } from "./blockBadge";
import { OWNER_BADGE_H, ownerBadgeHtml, ownerBadgeWidth } from "./ownerBadge";
import type { OwnerMark } from "./ownerBadge";
import {
  consentColor,
  consentFillOpacity,
  consentStrokeOpacity,
  unsubmittedStyle,
  calmZoneStyle,
} from "@/lib/consent";
import type { ConsentMap } from "@/lib/consent";
import { isOutside, OUTSIDE_STROKE, BLOCK_OUTSIDE_STROKE } from "./outsideStyle";
import { NOTE_BADGE_H, NOTE_BADGE_W, noteBadgeHtml, noteStrokes, noteTitle } from "./noteBadge";
import type { NoteMark } from "./noteBadge";
import { createNoteHost, noteBoxShift } from "./noteOverlay";
import type { NoteOverlay } from "./noteOverlay";
import { shiftLng } from "@/lib/geo";
import type { ParcelCollection, ParcelProps, Zone } from "@/lib/types";

/** 지도를 처음 열었을 때의 중심 — 논현동 177-14 필지 */
const MAP_CENTER: LatLngExpression = [37.508792, 127.029892];

/** 선택한 필지를 칠하는 색 */
const SELECTED_FILL = "#22c55e";

const BASEMAPS = {
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
  light: {
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
} as const;

export type Basemap = keyof typeof BASEMAPS;

type Ring = LatLngExpression[];

type PreparedParcel = {
  props: ParcelProps;
  ring: Ring;
};

function FlyTo({ target }: { target: [number, number] | null }) {
  const map = useMap();
  // 그릴 때마다 부르면 메모 상자를 여닫을 때도 되돌아가므로 자리가 바뀔 때만 간다
  useEffect(() => {
    if (target) map.flyTo(target, Math.max(map.getZoom(), 18), { duration: 0.7 });
  }, [map, target]);
  return null;
}

/** 메모 꼬리표 아래의 내용 상자 */
function NoteOverlayMarker({ box, flying }: { box: NoteOverlay; flying: boolean }) {
  const map = useMap();
  const [host] = useState(createNoteHost);
  const icon = useMemo(
    () => divIcon({ html: host.outer, className: "", iconSize: [0, 0], iconAnchor: [0, 0] }),
    [host],
  );
  useEffect(() => {
    const t = setTimeout(
      () => {
        const [x, y] = noteBoxShift(host, map.getContainer());
        if (x || y) map.panBy([x, y]);
      },
      flying ? 900 : 50,
    );
    return () => clearTimeout(t);
    // flying 은 상자를 연 순간의 값만 본다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, host, box.pnu, box.editing]);
  return (
    <>
      <Marker
        position={[box.anchor[0], shiftLng(box.anchor[1])]}
        icon={icon}
        interactive={false}
        keyboard={false}
        zIndexOffset={100000}
      />
      {createPortal(box.node, host.inner)}
    </>
  );
}

export default function MapView({
  parcels,
  boundary,
  consent: consentMap,
  zones,
  zoneOf,
  visibleZoneIds,
  selected,
  blocks,
  blockRows,
  hideConsent = false,
  owners,
  notes,
  onNoteClick,
  noteBox,
  basemap,
  flyTo,
  onParcelClick,
  onBlockClick,
  onOwnerClick,
}: {
  parcels: ParcelCollection;
  boundary: { geometry: { coordinates: number[][][] } };
  consent: ConsentMap;
  zones: Zone[];
  zoneOf: Map<string, Zone>;
  visibleZoneIds: Set<string>;
  selected: Set<string>;
  /** 블록별 면적 동의율. null 이면 표시를 그리지 않는다 */
  blocks: BlockConsent[] | null;
  /** 블록 표시에 띄울 줄 (면적 동의율·소유자 동의율·동의자 수) */
  blockRows: BlockRowKey[];
  /** 지번별 제출 색(초록 계열)과 구역 밖 점선을 끄고 구역 필지를 1·2·3종 색으로만 칠한다 */
  hideConsent?: boolean;
  /** 필지별 추정 소유자 수. null 이면 표시를 그리지 않는다 */
  owners: OwnerMark[] | null;
  /** 메모가 있는 지번. null 이면 표시를 그리지 않는다 */
  notes: NoteMark[] | null;
  onNoteClick: (mark: NoteMark, additive: boolean) => void;
  /** 꼬리표 아래에 펼친 메모 상자 */
  noteBox: NoteOverlay | null;
  basemap: Basemap;
  flyTo: [number, number] | null;
  onParcelClick: (props: ParcelProps, additive: boolean) => void;
  /** 블록 표시를 누르면 그 블록 필지를 고른다 */
  onBlockClick: (block: BlockConsent) => void;
  /** 소유자 수 표시를 누르면 그 필지를 고르고 판별 원인을 보여준다 */
  /** additive: 보조키를 누르고 눌러 기존 선택에 더하거나 뺀다 */
  onOwnerClick: (mark: OwnerMark, additive: boolean) => void;
}) {
  const prepared = useMemo<PreparedParcel[]>(
    () =>
      parcels.features.map((f) => ({
        props: f.properties,
        // 링 전체 — 두 번째 링부터는 Leaflet 이 구멍으로 그린다
        ring: f.geometry.coordinates.map((r) =>
          r.map(([lng, lat]) => [lat, shiftLng(lng)] as LatLngExpression),
        ) as unknown as Ring,
      })),
    [parcels],
  );

  const boundaryRing = useMemo<Ring>(
    () => boundary.geometry.coordinates[0].map(([lng, lat]) => [lat, lng] as LatLngExpression),
    [boundary],
  );

  const noted = useMemo(() => noteStrokes(notes), [notes]);

  const tile = BASEMAPS[basemap];

  return (
    <MapContainer
      center={MAP_CENTER}
      zoom={16}
      minZoom={13}
      maxZoom={19}
      className="h-full w-full"
      preferCanvas
      zoomControl
    >
      <TileLayer key={basemap} url={tile.url} attribution={tile.attribution} />

      <Polygon
        positions={boundaryRing}
        pathOptions={{
          color: "#94a3b8",
          weight: 2,
          dashArray: "6 6",
          fill: false,
          interactive: false,
        }}
      />

      {prepared.map(({ props, ring }) => {
        const zone = zoneOf.get(props.pnu);
        const inVisibleZone = zone ? visibleZoneIds.has(zone.id) : false;
        const isSelected = selected.has(props.pnu);

        const consent = consentMap[props.pnu];
        // 제출 표시를 끄면 명부가 없는 필지처럼 칠한다 (구역 밖 점선도 함께 빠진다). 툴팁은 그대로 둔다
        const paint = hideConsent ? undefined : consent;

        /**
         * 구역에 편입된 필지는 명부에 한 호도 없어도 0% 로 칠한다.
         * 회색으로 두면 "자료 없음" 과 "아무도 안 냈음" 이 구분되지 않는다.
         */
        // 반올림하지 않는다 — 0.4% 가 0% 로 접히면 제출이 있는 필지가 빨강이 된다
        // 명부에 올랐어도 한 호도 안 냈으면(제출 0) 참여의향서 없는 필지와 같이 칠한다
        const submitted = paint && paint.submitted > 0;
        const consentRatio = submitted
          ? (paint.submitted / paint.total) * 100
          : inVisibleZone || paint
            ? 0
            : null;

        // 제출이 없는 구역 필지는 용도지역(1·2·3종)별로 색을 나눈다
        const unsubmitted =
          consentRatio !== null && !submitted
            ? hideConsent ? calmZoneStyle() : unsubmittedStyle(props.zoning, !!blocks)
            : null;

        const base =
          submitted
            ? {
                // 제출률 색이 구역 색보다 우선한다
                color: consentColor(consentRatio!, !!blocks),
                // 명부에 제출 기록이 있는 필지는 테두리를 한 겹 굵게 해 눈에 띄게 한다
                weight: 2,
                opacity: consentStrokeOpacity(consentRatio!),
                fillColor: consentColor(consentRatio!, !!blocks),
                fillOpacity: consentFillOpacity(consentRatio!, !!blocks),
              }
          : unsubmitted
          ? {
              color: unsubmitted.color,
              weight: 1,
              opacity: unsubmitted.strokeOpacity,
              fillColor: unsubmitted.color,
              fillOpacity: unsubmitted.fillOpacity,
            }
          : {
              // 명부에도 구역에도 없는 필지는 배경으로 물린다
              color: "#94a3b8",
              weight: 0.6,
              fillColor: "#64748b",
              fillOpacity: 0.1,
            };

        // 구역 밖 제출 — 채움은 제출률 색 그대로, 테두리만 보라 점선으로 가른다
        const outside = paint && isOutside(props.pnu, paint, zoneOf);
        const outlined = outside
          ? { ...base, color: blocks ? BLOCK_OUTSIDE_STROKE : OUTSIDE_STROKE, weight: 2, opacity: 0.95, dashArray: "4 4" }
          : base;
        // 메모 표시 중이면 메모 지번은 채움은 두고 테두리만 태그 색 실선으로 굵게
        const noteStroke = noted.get(props.pnu);
        const styled = noteStroke
          ? { ...outlined, color: noteStroke, weight: 3, opacity: 1, dashArray: undefined }
          : outlined;

        return (
          <Polygon
            key={props.pnu}
            positions={ring}
            pathOptions={
              // 선택한 필지는 제출률·구역 색과 무관하게 항상 녹색 + 검은 테두리로 표시한다.
              isSelected
                ? {
                    ...base,
                    fillColor: SELECTED_FILL,
                    fillOpacity: 0.65,
                    color: "#000000",
                    weight: 3.5,
                    opacity: 1,
                    dashArray: "4 3",
                  }
                : styled
            }
            eventHandlers={{
              click: (e) => {
                const ev = e.originalEvent as MouseEvent;
                onParcelClick(props, ev.shiftKey || ev.ctrlKey || ev.metaKey);
              },
            }}
          >
            <Tooltip direction="top" opacity={1} sticky>
              <div className="text-[11px] leading-tight">
                <div className="font-semibold">논현동 {props.jibun}</div>
                <div className="text-slate-600">
                  {props.category} · {props.area}㎡
                </div>
                <div className="text-slate-500">{zone ? zone.name : "구역 미지정"}</div>
                {consent && (
                  <div className="font-medium text-emerald-700">
                    참여의향서 {consent.submitted}/{consent.total}호 (
                    {Math.round(consentRatio!)}%)
                  </div>
                )}
              </div>
            </Tooltip>
          </Polygon>
        );
      })}

      {/* 소유자 동의율이 낮은 블록은 검은 굵은 테두리와 반투명 덮개 */}
      {blocks?.filter(isLowBlock).map((b) => (
        <Polygon
          key={`low-${b.id}`}
          positions={b.outline.map((r) => r.map(([lng, lat]) => [lat, shiftLng(lng)] as LatLngExpression))}
          pathOptions={{
            color: LOW_BLOCK_STROKE,
            weight: LOW_BLOCK_WEIGHT,
            opacity: 0.95,
            fillColor: LOW_BLOCK_STROKE,
            fillOpacity: LOW_BLOCK_FILL_OPACITY,
          }}
          interactive={false}
        />
      ))}

      {blocks?.map((b) => (
        <Marker
          key={b.id}
          position={[b.anchor[0], shiftLng(b.anchor[1])]}
          icon={divIcon({
            html: blockBadgeHtml(b, blockRows),
            className: "",
            iconSize: [BLOCK_BADGE_W, blockBadgeH(blockRows.length)],
            iconAnchor: [BLOCK_BADGE_W / 2, blockBadgeH(blockRows.length) / 2],
          })}
          title={`블록 면적 동의율 ${b.areaRatio}% · 소유자 동의율 ${b.ownerRatio}% (${b.people}/${b.owners}명) · 필지 ${b.pnus.length}개`}
          eventHandlers={{ click: () => onBlockClick(b) }}
        />
      ))}

      {owners?.map((m) => {
        const w = ownerBadgeWidth(m.owners);
        return (
          <Marker
            key={m.pnu}
            position={[m.anchor[0], shiftLng(m.anchor[1])]}
            icon={divIcon({
              html: ownerBadgeHtml(m.owners, m.tone),
              className: "",
              iconSize: [w, OWNER_BADGE_H],
              iconAnchor: [w / 2, OWNER_BADGE_H / 2],
            })}
            title={`논현동 ${m.jibun} · 추정 소유자 ${m.owners}명`}
            eventHandlers={{
              click: (e) => {
                const ev = e.originalEvent as MouseEvent;
                onOwnerClick(m, ev.shiftKey || ev.ctrlKey || ev.metaKey);
              },
            }}
          />
        );
      })}

      {notes?.map((m) => (
        <Marker
          key={`note-${m.pnu}`}
          position={[m.anchor[0], shiftLng(m.anchor[1])]}
          zIndexOffset={1000}
          icon={divIcon({
            html: noteBadgeHtml(m),
            className: "",
            iconSize: [NOTE_BADGE_W, NOTE_BADGE_H],
            // 소유자 숫자와 겹치지 않게 필지 한가운데보다 위에 앉힌다
            iconAnchor: [NOTE_BADGE_W / 2, NOTE_BADGE_H + 10],
          })}
          title={noteTitle(m)}
          eventHandlers={{
            click: (e) => {
              const ev = e.originalEvent as MouseEvent;
              onNoteClick(m, ev.shiftKey || ev.ctrlKey || ev.metaKey);
            },
          }}
        />
      ))}

      {noteBox && <NoteOverlayMarker box={noteBox} flying={!!flyTo} />}

      <FlyTo target={flyTo} />
    </MapContainer>
  );
}
