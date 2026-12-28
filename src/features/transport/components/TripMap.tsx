'use client';

/**
 * The trip on a street map laid back in 3D, with pins that stand up from it. Pins are placed from
 * real coordinates only: where the passenger is picked up and dropped off, and the taxi when its
 * driver's app has reported a position. No route is drawn, because none is known here.
 */
import { useRef, useState } from 'react';
import styled, { useTheme } from 'styled-components';
import { clamp, useScrollRect } from '@/features/marketing/landing/kit/hooks';
import { paint } from '@/features/marketing/landing/palette';
import { env } from '@/lib/env';
import type { Point } from '../transport.api';
import { bleed } from './parts';

const SIZE = 640;
/** Where the map opens before there is a pickup. A city that isn't listed simply has no map yet. */
const CITY_CENTER: Record<string, Point> = {
  'modesto-ca': { lng: -120.9969, lat: 37.6391 },
  'san-jose-ca': { lng: -121.8863, lat: 37.3382 },
};

/** Web Mercator, 0–1 across the world. */
function world(p: Point) {
  const s = Math.sin((p.lat * Math.PI) / 180);
  return { x: (p.lng + 180) / 360, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) };
}

/** A centre and zoom that keep every point well inside the visible middle of the square. */
export function frame(points: Point[]): { center: Point; zoom: number } {
  const w = points.map(world);
  const span = (k: 'x' | 'y') => Math.max(...w.map((p) => p[k])) - Math.min(...w.map((p) => p[k]));
  const fit = (range: number, px: number) => (range ? Math.log2(px / (512 * range)) : 14);
  const mid = (k: 'lng' | 'lat') => (Math.max(...points.map((p) => p[k])) + Math.min(...points.map((p) => p[k]))) / 2;
  return {
    center: { lng: mid('lng'), lat: mid('lat') },
    zoom: Math.max(2, Math.floor(Math.min(14, fit(span('x'), 190), fit(span('y'), 190)) * 10) / 10),
  };
}

/** Where a point falls on the square, in percent. */
export function place(p: Point, view: { center: Point; zoom: number }) {
  const a = world(p);
  const c = world(view.center);
  const px = 512 * 2 ** view.zoom;
  return { left: 50 + ((a.x - c.x) * px * 100) / SIZE, top: 50 + ((a.y - c.y) * px * 100) / SIZE };
}

export function TripMap({ pickup, dropoff, taxi }: { pickup?: Point | null; dropoff?: Point | null; taxi?: Point | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [broken, setBroken] = useState(false);
  const dark = useTheme().mode === 'dark';
  useScrollRect(ref, (rect) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    ref.current?.style.setProperty('--lean', String(clamp(-rect.top / rect.height)));
  });

  const pins = [
    { key: 'Pickup', at: pickup, tone: paint.brick },
    { key: 'Drop-off', at: dropoff, tone: paint.blue },
    { key: 'Your taxi', at: taxi, tone: paint.ink },
  ].flatMap((p) => (p.at ? [{ ...p, at: p.at }] : []));
  const home = CITY_CENTER[env.defaultCity];
  const view = pins.length ? frame(pins.map((p) => p.at)) : home ? { center: home, zoom: 12.6 } : null;
  const src =
    view && env.mapboxToken && !broken
      ? `https://api.mapbox.com/styles/v1/mapbox/${dark ? 'navigation-night-v1' : 'streets-v12'}/static/${view.center.lng.toFixed(5)},${view.center.lat.toFixed(5)},${view.zoom}/${SIZE}x${SIZE}@2x?access_token=${env.mapboxToken}`
      : null;

  return (
    <Stage ref={ref} role="img" aria-label={pins.length ? `Map showing ${pins.map((p) => p.key.toLowerCase()).join(' and ')}` : 'Map of the area'}>
      <Plane>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- a one-off map picture; the image optimiser would only cache other people's trips
          <img key={src} src={src} alt="" onError={() => setBroken(true)} />
        ) : null}
        {view
          ? pins.map((p) => {
              const at = place(p.at, view);
              return (
                <Pin key={p.key} style={{ left: `${at.left}%`, top: `${at.top}%`, '--tone': p.tone } as React.CSSProperties}>
                  <b>{p.key}</b>
                  <i />
                </Pin>
              );
            })
          : null}
      </Plane>
      {src ? <Credit>© Mapbox © OpenStreetMap</Credit> : null}
    </Stage>
  );
}

const Stage = styled.div`
  ${bleed}
  --tilt: calc(44deg + var(--lean, 0) * 18deg);
  position: relative;
  height: 330px;
  margin-top: -${({ theme }) => theme.space[4]}px;
  overflow: hidden;
  perspective: 760px;
  background: ${({ theme }) => (theme.mode === 'dark' ? '#0b1322' : '#dfe6ee')};
`;
const Plane = styled.div`
  position: absolute;
  left: 50%;
  top: 46%;
  width: 620px;
  aspect-ratio: 1;
  transform: translate(-50%, -50%) rotateX(var(--tilt));
  transform-style: preserve-3d;
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    /* The far edge fades like distance; the pins never do. */
    mask: linear-gradient(transparent 12%, #000 42%);
  }
`;
const Pin = styled.div`
  position: absolute;
  display: grid;
  justify-items: center;
  /* Stands up from its foot: undo the plane's tilt around the bottom edge. */
  transform-origin: 50% 100%;
  transform: translate(-50%, -100%) rotateX(calc(var(--tilt) * -1));
  b {
    padding: 6px 12px;
    border-radius: 999px;
    background: var(--tone);
    color: ${paint.white};
    font-size: 15px;
    font-weight: 750;
    white-space: nowrap;
    box-shadow: 0 0 0 2px ${paint.white};
  }
  i {
    width: 4px;
    height: 34px;
    border-radius: 0 0 4px 4px;
    background: var(--tone);
    box-shadow: 0 0 0 1px ${paint.white};
  }
`;
const Credit = styled.small`
  position: absolute;
  right: 8px;
  top: 6px;
  z-index: 2;
  font-size: 11px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
