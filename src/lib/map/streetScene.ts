/**
 * The things standing on the product map in 3D: a truck or cart for each open business, the people
 * waiting at it, pickup hubs, event tents, and you. Each is built from plain prisms that Mapbox
 * extrudes, so there is no model to download and they share the buildings' light and depth.
 *
 * Everything drawn stands for something real: one person per place in a business's line, a truck
 * where a live session is, a figure where the phone says you are. Nothing is added for decoration.
 */
import type { Map as MapboxMap, GeoJSONSource } from 'mapbox-gl';
import type { LngLat } from '@/types';
import type { ThemeMode } from '@/styles/tokens';

export type FigureKind = 'truck' | 'cart' | 'hub' | 'tent' | 'you';
export interface StreetFigure {
  kind: FigureKind;
  /** Body colour; the category's hue. */
  color: string;
  /** People in line, from the live queue. */
  queue?: number;
  /** Moving right now: headlights on, nobody drawn at the window. */
  driving?: boolean;
}
export interface PlacedFigure extends StreetFigure {
  id: string;
  lngLat: LngLat;
  /** Compass direction the front points, in degrees. */
  heading: number;
  /** 0 to 1 while it rises out of the street. */
  rise: number;
  /** Turns the people a little, so a line never stands frozen. */
  sway?: number;
}

type Ring = [number, number][];
interface Prism {
  ring: Ring;
  base: number;
  top: number;
  color: string;
}

/** How long a truck is on screen, in pixels, until the street is close enough for its true size. */
const TRUCK_PX = 66;
const TRUCK_M = 7;
export const MAX_QUEUE_DRAWN = 6;

const metresPerPixel = (lat: number, zoom: number) =>
  (40_075_016.7 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom);
/** Real size when close; larger than life further out, so a truck can still be read as a truck. */
export const figureScale = (lat: number, zoom: number) =>
  Math.max(1, (TRUCK_PX * metresPerPixel(lat, zoom)) / TRUCK_M);

const box = (x0: number, x1: number, y0: number, y1: number): Ring => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
const oval = (cx: number, cy: number, rx: number, ry = rx, n = 10): Ring =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });

const mix = (hex: string, to: number, t: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.round(((n >> s) & 255) * (1 - t) + to * t);
  return `#${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
};

/** x runs forward, y to the serving side; both in metres from the figure's centre. */
function truck(color: string, driving: boolean): Prism[] {
  const dark = mix(color, 0, 0.35);
  const parts: Prism[] = [];
  for (const x of [-2.2, 2.3]) {
    for (const y of [-1.12, 0.84]) parts.push({ ring: box(x - 0.42, x + 0.42, y, y + 0.28), base: 0, top: 0.84, color: '#17191f' });
  }
  parts.push(
    { ring: box(-3.5, 3.4, -1.05, 1.05), base: 0.38, top: 0.7, color: '#2b2f38' },
    { ring: box(-3.5, 1.5, -1.12, 1.12), base: 0.7, top: 1.15, color: dark },
    { ring: box(-3.5, 1.5, -1.12, 1.12), base: 1.15, top: 2.95, color },
    { ring: box(-3.4, 1.4, -1.02, 1.02), base: 2.95, top: 3.05, color: mix(color, 255, 0.45) },
    // Cab: bonnet, glass, roof.
    { ring: box(1.5, 3.45, -1.02, 1.02), base: 0.7, top: 1.45, color: dark },
    { ring: box(1.5, 2.95, -0.98, 0.98), base: 1.45, top: 2.15, color: '#223049' },
    { ring: box(1.5, 2.75, -1.0, 1.0), base: 2.15, top: 2.3, color },
    { ring: box(3.45, 3.52, -0.9, -0.55), base: 0.85, top: 1.15, color: driving ? '#fff4c4' : '#c9ced8' },
    { ring: box(3.45, 3.52, 0.55, 0.9), base: 0.85, top: 1.15, color: driving ? '#fff4c4' : '#c9ced8' },
    { ring: oval(-2.3, 0, 0.32), base: 3.05, top: 3.45, color: '#8c94a3' },
  );
  if (!driving) {
    parts.push(
      { ring: box(-2.7, 0.7, 1.12, 1.18), base: 1.4, top: 2.3, color: '#ffe3a3' },
      { ring: box(-2.8, 0.8, 1.12, 1.5), base: 1.28, top: 1.38, color: '#d5dae3' },
    );
    for (let i = 0; i < 6; i += 1) {
      const x = -2.9 + i * 0.63;
      parts.push({ ring: box(x, x + 0.63, 1.12, 2.15), base: 2.38, top: 2.48, color: i % 2 ? '#ffffff' : dark });
    }
  }
  return parts;
}

function cart(color: string): Prism[] {
  const parts: Prism[] = [
    { ring: box(-0.95, -0.6, -0.72, 0.72), base: 0, top: 0.6, color: '#17191f' },
    { ring: box(0.6, 0.95, -0.72, 0.72), base: 0, top: 0.6, color: '#17191f' },
    { ring: box(-1.4, 1.4, -0.65, 0.65), base: 0.35, top: 1.25, color },
    { ring: box(-1.55, 1.55, -0.8, 0.8), base: 1.25, top: 1.34, color: '#e4e7ec' },
    { ring: oval(-0.7, -0.1, 0.24), base: 1.34, top: 1.8, color: '#a8b0bd' },
  ];
  for (const x of [-1.35, 1.27]) for (const y of [-0.65, 0.57]) parts.push({ ring: box(x, x + 0.08, y, y + 0.08), base: 1.34, top: 2.5, color: '#767e8c' });
  for (let i = 0; i < 6; i += 1) {
    const x = -1.8 + i * 0.6;
    parts.push({ ring: box(x, x + 0.6, -1.1, 1.1), base: 2.5, top: 2.62, color: i % 2 ? '#ffffff' : mix(color, 0, 0.2) });
  }
  return parts;
}

const hub = (color: string): Prism[] => [
  { ring: box(-2.6, 2.6, -1.8, 1.8), base: 0, top: 2.8, color: '#d9d4c9' },
  { ring: box(-2.8, 2.8, -2, 2), base: 2.8, top: 3.1, color },
  { ring: box(-1.7, 0.5, 1.8, 1.88), base: 0, top: 2.2, color: '#5c6472' },
  { ring: box(1.1, 2.0, 1.8, 1.88), base: 0, top: 2.1, color: '#223049' },
];

function tent(color: string): Prism[] {
  const parts: Prism[] = [];
  for (const x of [-1.9, 1.8]) for (const y of [-1.9, 1.8]) parts.push({ ring: box(x, x + 0.1, y, y + 0.1), base: 0, top: 2.2, color: '#d5dae3' });
  for (let i = 0; i < 7; i += 1) {
    const r = 2.1 - i * 0.3;
    parts.push({ ring: box(-r, r, -r, r), base: 2.2 + i * 0.22, top: 2.42 + i * 0.22, color: i % 2 ? mix(color, 255, 0.18) : color });
  }
  return parts;
}

const CLOTHES = [
  ['#2f4d7a', '#23262e'],
  ['#7a3b32', '#3a4252'],
  ['#e6e1d6', '#2c3440'],
  ['#3f5b49', '#5a5348'],
  ['#39404d', '#6f7785'],
  ['#8a6a3e', '#262a33'],
] as const;
const SKIN = ['#8d5a3c', '#e0ac88', '#5e3b27', '#c68a63', '#f0c6a6', '#74482f'] as const;
const HAIR = ['#1c1613', '#4a3222', '#15120f', '#2a1d15', '#8a6b43', '#1c1613'] as const;

/** One adult, 1.75 m, facing `turn` radians from the figure's own forward. */
function person(x: number, y: number, turn: number, who: number, shirt?: string): Prism[] {
  const [top, trousers] = CLOTHES[who % CLOTHES.length]!;
  const skin = SKIN[who % SKIN.length]!;
  const hair = HAIR[who % HAIR.length]!;
  const coat = shirt ?? top;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const at = (ring: Ring): Ring => ring.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]);
  return [
    { ring: at(oval(0.05, 0.1, 0.13, 0.07)), base: 0, top: 0.09, color: '#1b1d22' },
    { ring: at(oval(0.05, -0.1, 0.13, 0.07)), base: 0, top: 0.09, color: '#1b1d22' },
    { ring: at(oval(0, 0.1, 0.085)), base: 0.09, top: 0.86, color: trousers },
    { ring: at(oval(0, -0.1, 0.085)), base: 0.09, top: 0.86, color: trousers },
    { ring: at(oval(0, 0, 0.13, 0.19)), base: 0.84, top: 1.12, color: coat },
    { ring: at(oval(0, 0, 0.14, 0.23)), base: 1.12, top: 1.44, color: coat },
    { ring: at(oval(0.02, 0.27, 0.06)), base: 0.86, top: 1.4, color: mix(coat, 0, 0.12) },
    { ring: at(oval(0.02, -0.27, 0.06)), base: 0.86, top: 1.4, color: mix(coat, 0, 0.12) },
    { ring: at(oval(0.02, 0.27, 0.05)), base: 0.76, top: 0.86, color: skin },
    { ring: at(oval(0.02, -0.27, 0.05)), base: 0.76, top: 0.86, color: skin },
    { ring: at(oval(0, 0, 0.06)), base: 1.44, top: 1.52, color: skin },
    { ring: at(oval(0.01, 0, 0.1, 0.085)), base: 1.52, top: 1.68, color: skin },
    { ring: at(oval(-0.045, 0, 0.075, 0.095)), base: 1.56, top: 1.7, color: hair },
    { ring: at(oval(-0.01, 0, 0.1, 0.09)), base: 1.68, top: 1.75, color: hair },
  ];
}

/** People read at half the size of a truck, so they are drawn a little large beside one. */
const PERSON = 1.55;

export function prismsOf(f: PlacedFigure): Prism[] {
  const people = (n: number, startY: number): Prism[] =>
    Array.from({ length: Math.min(n, MAX_QUEUE_DRAWN) }, (_, i) => {
      // Facing the window; the line bends along the kerb after the third place.
      const x = -1 + (i > 2 ? (i - 2) * 1.15 : 0);
      const y = startY + Math.min(i, 2) * 1.15;
      const facing = i > 2 ? Math.PI : -Math.PI / 2;
      const turn = facing + (f.sway ?? 0) * (i % 2 ? 0.5 : -0.35);
      return person(x / PERSON, y / PERSON, turn, i + f.id.length).map((p) => ({
        ...p,
        ring: p.ring.map(([a, b]) => [a * PERSON, b * PERSON]) as Ring,
        base: p.base * PERSON,
        top: p.top * PERSON,
      }));
    }).flat();

  switch (f.kind) {
    case 'truck':
      return [...truck(f.color, Boolean(f.driving)), ...(f.driving ? [] : people(f.queue ?? 0, 2.6))];
    case 'cart':
      return [...cart(f.color), ...(f.driving ? [] : people(f.queue ?? 0, 1.8))];
    case 'hub':
      return hub(f.color);
    case 'tent':
      return tent(f.color);
    case 'you':
      return person(0, 0, f.sway ?? 0, 1, f.color).map((p) => ({
        ...p,
        ring: p.ring.map(([a, b]) => [a * 2.1, b * 2.1]) as Ring,
        base: p.base * 2.1,
        top: p.top * 2.1,
      }));
  }
}

const FOOTPRINT: Record<FigureKind, Ring> = {
  truck: box(-3.7, 3.7, -1.4, 1.5),
  cart: oval(0, 0, 1.9, 1.3),
  hub: box(-3, 3, -2.2, 2.2),
  tent: box(-2.3, 2.3, -2.3, 2.3),
  you: oval(0, 0, 0.7),
};

export function sceneFeatures(figures: PlacedFigure[], zoom: number) {
  const solids: GeoJSON.Feature[] = [];
  const shadows: GeoJSON.Feature[] = [];
  for (const f of figures) {
    const [lng, lat] = f.lngLat;
    const k = figureScale(lat, zoom);
    const east = k / (111_320 * Math.cos((lat * Math.PI) / 180));
    const north = k / 110_540;
    // Heading 0 is north; local x is forward, local y is to the left of it.
    const a = Math.PI / 2 - (f.heading * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const place = (ring: Ring, dx = 0, dy = 0) => {
      const out = ring.map(([x, y]) => [lng + (x * c - y * s + dx) * east, lat + (x * s + y * c + dy) * north]);
      return [[...out, out[0]!]];
    };
    for (const p of prismsOf(f)) {
      solids.push({
        type: 'Feature',
        properties: { id: f.id, color: p.color, base: p.base * k * f.rise, top: p.top * k * f.rise },
        geometry: { type: 'Polygon', coordinates: place(p.ring) },
      });
    }
    shadows.push({
      type: 'Feature',
      properties: { id: f.id },
      geometry: { type: 'Polygon', coordinates: place(FOOTPRINT[f.kind], 0.45, -0.45) },
    });
  }
  return {
    solids: { type: 'FeatureCollection' as const, features: solids },
    shadows: { type: 'FeatureCollection' as const, features: shadows },
  };
}

export const FIGURES_LAYER = 'ss-street-figures';
export const SHADOWS_LAYER = 'ss-street-shadows';

/** Draws the figures, creating the layers the first time and after any style reload. */
export function drawStreetScene(map: MapboxMap, figures: PlacedFigure[]): void {
  const data = sceneFeatures(figures, map.getZoom());
  const solids = map.getSource<GeoJSONSource>(FIGURES_LAYER);
  if (solids) {
    solids.setData(data.solids);
    map.getSource<GeoJSONSource>(SHADOWS_LAYER)?.setData(data.shadows);
    return;
  }
  map.addSource(SHADOWS_LAYER, { type: 'geojson', data: data.shadows });
  map.addSource(FIGURES_LAYER, { type: 'geojson', data: data.solids, tolerance: 0 });
  map.addLayer({
    id: SHADOWS_LAYER,
    type: 'fill',
    source: SHADOWS_LAYER,
    paint: { 'fill-color': '#0b1020', 'fill-opacity': 0.28 },
  });
  map.addLayer({
    id: FIGURES_LAYER,
    type: 'fill-extrusion',
    source: FIGURES_LAYER,
    paint: {
      'fill-extrusion-color': ['get', 'color'],
      'fill-extrusion-base': ['get', 'base'],
      'fill-extrusion-height': ['get', 'top'],
      'fill-extrusion-vertical-gradient': false,
    },
  });
}

/** Lights the street from where the sun stands at this hour, so façades change through the day. */
export function sunlight(date: Date, mode: ThemeMode) {
  const hour = date.getHours() + date.getMinutes() / 60;
  // After dark there is no sun to follow: an even light from the south-west.
  const day = hour < 6 || hour > 18 ? 0.7 : (hour - 6) / 12;
  const up = Math.sin(day * Math.PI);
  return {
    anchor: 'map' as const,
    position: [1.3, 90 + day * 180, 75 - up * 45] as [number, number, number],
    color: mode === 'dark' ? '#b9cbff' : up < 0.35 ? '#ffead2' : '#ffffff',
    intensity: mode === 'dark' ? 0.35 : 0.5,
  };
}

/** Compass direction from one point to another, in degrees. */
export function headingBetween(a: LngLat, b: LngLat): number {
  const x = (b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180);
  return (Math.atan2(x, b[1] - a[1]) * 180) / Math.PI;
}
