"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { control, divIcon, latLngBounds } from "leaflet";
import { MapContainer, Marker, Polygon, TileLayer, useMap } from "react-leaflet";
import type { BlockConsent } from "@/lib/blocks";
import type { ParcelCollection } from "@/lib/types";
import { LOW_OWNER_RATIO, isLowBlock } from "./blockBadge";
import { loadNaverMaps } from "./NaverMapView";
import { shiftLng } from "@/lib/geo";

const BANDS = [
  { min: 60, label: "60% 이상", color: "#087456" },
  { min: 40, label: "40% 이상 ~ 60% 미만", color: "#4ba789" },
  { min: 20, label: "20% 이상 ~ 40% 미만", color: "#81bea5" },
  { min: 0, label: "0% 초과 ~ 20% 미만", color: "#778e8e" },
];
const ZERO = { label: "0%", color: "#647685" };
const PRIORITY_STROKE = "#152d43";
const parcelStroke = (ratio: number) => ratio < LOW_OWNER_RATIO ? "#4b626e" : "#2d8068";
const rings = (coordinates: number[][][]) =>
  coordinates.map((ring) => ring.map(([lng, lat]) => [lat, lng] as [number, number]));
const percent = (value: number) => value.toLocaleString("ko-KR", { maximumFractionDigits: 1 }) + "%";
type PhotoParcel = { pnu: string; coordinates: number[][][]; color: string; ownerRatio: number };

function NaverPhotoMap({ clientId, keyParam, blocks, parcels, onLoad, onError }: {
  clientId: string;
  keyParam: string;
  blocks: BlockConsent[];
  parcels: PhotoParcel[];
  onLoad: (ready: boolean) => void;
  onError: (failed: boolean) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    let instance: any;
    const listeners: any[] = [];
    const previousAuthFailure = window.navermap_authFailure;
    const authFailure = () => {
      onLoad(false);
      onError(true);
      previousAuthFailure?.();
    };
    window.navermap_authFailure = authFailure;
    loadNaverMaps(clientId, keyParam).then(() => {
      if (cancelled || !host.current) return;
      const maps = window.naver.maps;
      instance = new maps.Map(host.current, {
        center: new maps.LatLng(37.508792, 127.029892),
        zoom: 17,
        maxZoom: 19,
        baseTileOpacity: 0.72,
        scaleControl: true,
      });
      listeners.push(maps.Event.addListener(instance, "tilesloaded", () => onLoad(true)));
      setMap(instance);
    }).catch(() => { if (!cancelled) onError(true); });
    return () => {
      cancelled = true;
      if (window.navermap_authFailure === authFailure) window.navermap_authFailure = previousAuthFailure;
      for (const listener of listeners) window.naver.maps.Event.removeListener(listener);
      if (instance) queueMicrotask(() => instance.destroy());
    };
  }, [clientId, keyParam, onLoad, onError]);

  useEffect(() => {
    if (!map || !host.current) return;
    const { LatLng, Point, Size, Polygon, Marker } = window.naver.maps;
    const paths = (coordinates: number[][][]) =>
      coordinates.map((ring) => ring.map(([lng, lat]) => new LatLng(lat, shiftLng(lng))));
    const points = blocks.flatMap((block) => paths(block.outline).flat());
    const overlays = parcels.map(({ coordinates, color, ownerRatio }) => new Polygon({
      map, paths: paths(coordinates), clickable: false,
      strokeColor: parcelStroke(ownerRatio), strokeWeight: 1, strokeOpacity: 0.8,
      fillColor: color, fillOpacity: 0.82,
    }));
    for (const block of blocks) {
      const outline = paths(block.outline);
      if (isLowBlock(block)) {
        overlays.push(new Polygon({
          map, paths: outline, clickable: false, zIndex: 2,
          strokeColor: PRIORITY_STROKE, strokeWeight: 4, fillOpacity: 0,
        }));
      }
      const ratio = document.createElement("span");
      ratio.className = `photo-ratio${block.ownerRatio >= 60 ? " photo-ratio-high" : ""}`;
      ratio.style.width = "48px";
      ratio.style.height = "22px";
      ratio.textContent = percent(block.ownerRatio);
      overlays.push(new Marker({
        map, position: new LatLng(block.anchor[0], shiftLng(block.anchor[1])),
        clickable: false, zIndex: 3,
        icon: { content: ratio, size: new Size(48, 22), anchor: new Point(24, 11) },
      }));
    }
    const element = host.current.parentElement!;
    const fit = () => {
      map.setSize(new Size(element.clientWidth, element.clientHeight));
      if (points.length) map.fitBounds(points, { top: 42, right: 34, bottom: 42, left: 34 });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => {
      observer.disconnect();
      for (const overlay of overlays) overlay.setMap(null);
    };
  }, [map, blocks, parcels]);

  return <div ref={host} className="absolute inset-0 bg-slate-100" />;
}

function MapFraming({ blocks }: { blocks: BlockConsent[] }) {
  const map = useMap();
  useEffect(() => {
    const bounds = latLngBounds(blocks.flatMap((block) => rings(block.outline).flat()));
    const fit = () => {
      map.invalidateSize({ pan: false });
      if (bounds.isValid()) {
        map.fitBounds(bounds, {
          paddingTopLeft: [34, 42],
          paddingBottomRight: [34, 42],
          maxZoom: 18.5,
          animate: false,
        });
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(map.getContainer());
    const scale = control.scale({ imperial: false, maxWidth: 180 }).addTo(map);
    return () => {
      observer.disconnect();
      scale.remove();
    };
  }, [blocks, map]);
  return null;
}

export default function PhotoMap({
  naverClientId,
  naverKeyParam,
  blocks,
  parcels,
  error,
  onClose,
}: {
  naverClientId: string;
  naverKeyParam: string;
  blocks: BlockConsent[];
  parcels: ParcelCollection;
  error: string | null;
  onClose: () => void;
}) {
  const [tilesReady, setTilesReady] = useState(false);
  const [tileError, setTileError] = useState(false);
  const failedTiles = useRef(new Set<HTMLElement>());
  const tileEvents = useMemo(() => ({
    loading: () => setTilesReady(false),
    tileerror: ({ tile }: { tile: HTMLElement }) => failedTiles.current.add(tile),
    tileunload: ({ tile }: { tile: HTMLElement }) => {
      failedTiles.current.delete(tile);
      if (!failedTiles.current.size) setTileError(false);
    },
    load: () => {
      const failed = failedTiles.current.size > 0;
      setTileError(failed);
      setTilesReady(!failed);
    },
  }), []);
  const byParcel = useMemo(() => {
    const entries = new Map<string, BlockConsent>();
    for (const block of blocks) for (const pnu of block.pnus) entries.set(pnu, block);
    return entries;
  }, [blocks]);
  const photoParcels = useMemo(() => parcels.features.flatMap(({ properties: { pnu }, geometry }): PhotoParcel[] => {
    const block = byParcel.get(pnu);
    if (!block) return [];
    const ownerRatio = block.ownerRatio;
    const color = ownerRatio ? BANDS.find((band) => ownerRatio >= band.min)!.color : ZERO.color;
    return [{ pnu, coordinates: geometry.coordinates, color, ownerRatio }];
  }), [parcels, byParcel]);
  const totals = blocks.reduce(
    (sum, block) => ({ people: sum.people + block.people, owners: sum.owners + block.owners }),
    { people: 0, owners: 0 },
  );
  const ready = !error && blocks.length > 0;
  const date = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());

  return (
    <section className="photo-sheet absolute inset-0 z-[2000] flex flex-col bg-slate-50 text-slate-900" aria-label="사진 모드">
      <div className="photo-actions flex shrink-0 flex-wrap items-center justify-end gap-2 border-b border-slate-200 bg-white px-4 py-2">
        {tileError && <span role="status" className="mr-auto text-xs text-red-700">배경 지도를 불러오지 못했습니다. 사진 모드를 다시 열어 주세요.</span>}
        <button type="button" className="rounded-lg bg-[#193953] px-3 py-1.5 text-sm text-white disabled:opacity-40" disabled={!ready || !tilesReady || tileError} onClick={() => window.print()}>
          인쇄 / PDF 저장
        </button>
        <button type="button" className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm" onClick={onClose}>
          사진 모드 닫기
        </button>
      </div>
      <div className="photo-layout grid min-h-0 flex-1">
        <aside className="photo-sidebar flex min-h-0 flex-col gap-3 overflow-auto p-3 lg:p-4">
          <header className="rounded-2xl rounded-br-[2.75rem] bg-gradient-to-br from-[#17344e] to-[#315976] px-5 py-4 text-white">
            <h1 className="text-xl font-bold leading-snug tracking-tight lg:text-2xl">논현1동 도심복합사업<br />동의율 현황</h1>
            <p className="mt-2 text-xs text-sky-100">작성일 {date}</p>
          </header>
          <section className="rounded-xl border border-slate-300 bg-white px-4 py-3">
            <h2 className="text-sm font-bold">전체 소유자 동의율</h2>
            <div className="my-1 text-4xl font-extrabold tabular-nums text-emerald-800">
              {ready && totals.owners ? percent(totals.people / totals.owners * 100) : "—"}
            </div>
            <dl className="mt-2 divide-y divide-slate-200 text-sm">
              {[
                ["블록 내 필지", byParcel.size, "필지"],
                ["동의자", totals.people, "명"],
                ["추정 소유자", totals.owners, "명"],
              ].map(([label, count, unit]) => (
                <div key={label} className="flex justify-between gap-2 border-slate-200 py-1.5 first:border-t">
                  <dt>{label}</dt><dd className="font-semibold tabular-nums">{ready ? `${count.toLocaleString("ko-KR")}${unit}` : "—"}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="rounded-xl border border-slate-300 bg-white px-4 py-3">
            <h2 className="mb-2 text-sm font-bold">블록별 소유자 동의율</h2>
            <ul className="space-y-1.5 text-xs">
              {[...BANDS, ZERO].map(({ label, color }) => (
                <li key={label} className="flex items-center gap-2">
                  <span className="h-4 w-7 shrink-0 rounded-sm border border-slate-900/10" style={{ background: color }} />
                  {label}
                </li>
              ))}
              <li className="flex items-center gap-2">
                <span className="h-4 w-7 shrink-0 rounded border-[3px]" style={{ borderColor: PRIORITY_STROKE }} />
                중점 관리 블록 ({LOW_OWNER_RATIO}% 미만)
              </li>
            </ul>
          </section>
        </aside>
        <div className="relative min-h-0 min-w-0">
          {naverClientId ? (
            <NaverPhotoMap clientId={naverClientId} keyParam={naverKeyParam} blocks={blocks} parcels={photoParcels} onLoad={setTilesReady} onError={setTileError} />
          ) : <MapContainer center={[37.508792, 127.029892]} zoom={16} zoomSnap={0.25} maxZoom={20} zoomControl={false} className="h-full w-full" preferCanvas>
            <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxNativeZoom={19} maxZoom={20} eventHandlers={tileEvents}
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
            <MapFraming blocks={blocks} />
            {photoParcels.map(({ pnu, coordinates, ownerRatio, color }) => (
              <Polygon key={pnu} positions={rings(coordinates)} interactive={false}
                pathOptions={{ color: parcelStroke(ownerRatio), weight: 0.8, opacity: 0.8, fillColor: color, fillOpacity: 0.82 }} />
            ))}
            {blocks.filter(isLowBlock).map((block) => (
              <Polygon key={block.id} positions={rings(block.outline)} interactive={false}
                pathOptions={{ color: PRIORITY_STROKE, weight: 4, fill: false }} />
            ))}
            {blocks.map((block) => (
              <Marker key={block.id} position={block.anchor} interactive={false} keyboard={false}
                icon={divIcon({
                  className: `photo-ratio${block.ownerRatio >= 60 ? " photo-ratio-high" : ""}`,
                  html: percent(block.ownerRatio),
                  iconSize: [48, 22],
                  iconAnchor: [24, 11],
                })} />
            ))}
          </MapContainer>}
          <div className="pointer-events-none absolute right-4 top-3 z-[500] flex flex-col items-center text-sm font-bold" aria-label="북쪽">
            N<span aria-hidden="true">▲</span>
          </div>
          {!ready && <div role="status" className="absolute left-1/2 top-1/2 z-[500] w-max max-w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white px-4 py-3 text-sm shadow">
            {error ?? (parcels.features.length ? "표시할 블록이 없습니다." : "필지를 불러오는 중…")}
          </div>}
        </div>
      </div>
    </section>
  );
}
