'use client';

/**
 * Map (docs/06 §2.6h, docs/13 C-10) — the single Mapbox GL JS wrapper, upgraded with the hero
 * scene's treatment (LP-2) adapted for the product surface:
 *  - capability ladder: cinematic tier (desktop) gets the dusk camera (pitch/bearing), 3D
 *    building extrusions + fog, and a 3D/2D toggle; lite tier (mobile/low-end) stays flat & fast
 *  - `focus` camera API: eased recenter with optional padding, so callers can keep a selected
 *    pin visible above a bottom sheet (the key mobile interaction)
 *  - marker glide: live position deltas ease pins to their new location instead of teleporting
 *    (instant under prefers-reduced-motion)
 *  - React markers via portals; provider isolated so a MapLibre swap stays a one-file change;
 *    graceful placeholder without a token. Client-only: mount via next/dynamic({ ssr: false }).
 */
import 'mapbox-gl/dist/mapbox-gl.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styled, { useTheme } from 'styled-components';
import { Minus, Plus } from 'lucide-react';
import type { Map as MapboxMap, Marker as MapboxMarker } from 'mapbox-gl';
import { env, isMapConfigured } from '@/lib/env';
import { DEFAULT_CENTER, DEFAULT_ZOOM, getMapStyle } from '@/lib/map/mapbox';
import { applyBasemapStyle } from '@/lib/map/basemap';
import { useMapCapability } from '@/lib/map/capability';
import {
  CINEMATIC_CAMERA,
  STREET_CAMERA,
  EASE_DECELERATE,
  FLAT_CAMERA,
  installCinematicLayers,
} from '@/lib/map/cinematic';
import {
  drawStreetScene,
  FIGURES_LAYER,
  headingBetween,
  sunlight,
  type PlacedFigure,
  type StreetFigure,
} from '@/lib/map/streetScene';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ClusterPin } from './ClusterPin';
import type { LngLat } from '@/types';
import { Map as MapIcon } from 'lucide-react';

export interface MapMarker {
  id: string;
  lngLat: LngLat;
  node: ReactNode;
  /**
   * Stacking priority — higher renders above lower (docs §9.3, via STATUS_PRIORITY). A live
   * driving vendor must never be occluded by a closed one. Applied to the marker element's
   * z-index; omit for the default 0.
   */
  priority?: number;
  /**
   * The marker's identity colour (a business's category hue). A cluster draws its members' tints
   * as proportional arcs, so "5 here" also says "mostly food" (master spec §5.2). Omit for none.
   */
  tint?: string;
  /** What stands on the street here in the 3D view; `node` floats above it. */
  figure?: StreetFigure;
}

export interface MapViewport {
  center: LngLat;
  zoom: number;
  bounds: { sw: LngLat; ne: LngLat };
}

/**
 * C-3 — a data-driven layer, for things there are too many of to be React markers.
 *
 * Demand is thousands of weighted points; rendering those as DOM nodes would stall the main thread
 * on exactly the low-end devices this product targets. A GL heatmap layer draws them on the GPU for
 * free. Markers stay React for anything tappable and identity-bearing (a business, a hub); this is
 * for ambient signal.
 *
 * Kept deliberately narrow — points and a paint object — rather than exposing Mapbox's full layer
 * API, so the MapLibre swap the wrapper exists to enable stays a one-file change.
 */
export interface MapDataLayer {
  id: string;
  /** GeoJSON features; `weight` on a point drives heatmap intensity. */
  points: Array<{ lngLat: LngLat; weight?: number; properties?: Record<string, unknown> }>;
  type: 'heatmap' | 'circle';
  paint: Record<string, unknown>;
  /** Drawn beneath this layer id when present — keeps ambient data under labels and markers. */
  beforeId?: string;
  visible?: boolean;
}

export interface MapPadding {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

/** Eased camera move; omit `center` to adjust only padding/zoom (e.g. sheet open/close). */
export interface MapFocus {
  center?: LngLat;
  zoom?: number;
  padding?: MapPadding;
  /** Swing part-way round the place on arrival (3D view only). */
  orbit?: boolean;
  nonce: number;
}

export interface MapProps {
  center?: LngLat;
  zoom?: number;
  markers?: MapMarker[];
  /** C-3: GPU-drawn ambient data (demand heat). See `MapDataLayer`. */
  dataLayers?: MapDataLayer[];
  /** Imperative recenter: bump `nonce` to fly to a new center (e.g. Serve Near Me). */
  flyTo?: { center: LngLat; zoom?: number; nonce: number };
  /** Richer eased camera API (supersedes flyTo; both are honored). */
  focus?: MapFocus;
  /** Cinematic tier opt-out for utility embeds that must stay flat. */
  enhanced?: boolean;
  /** Stand trucks, people and buildings up in 3D, on phones too. Ignored where the device can't. */
  street?: boolean;
  /** Where the phone says the person is. Never a guess. */
  you?: LngLat;
  /** Tapping a 3D figure, by marker id. */
  onFigureClick?: (id: string) => void;
  onMoveEnd?: (viewport: MapViewport) => void;
  onLoad?: () => void;
  ariaLabel?: string;
  /**
   * Extra buttons for the control rail (master spec §5.2: one glass rail — zoom, locate, pitch,
   * layers). The map owns zoom and pitch; the screen supplies what only it knows (locate, layers).
   */
  railControls?: ReactNode;
  /** Distance from the bottom edge the rail must clear (e.g. a bottom sheet's peek), in px. */
  railBottomOffset?: number;
}

interface MarkerEntry {
  marker: MapboxMarker;
  el: HTMLElement;
  current: LngLat;
  target: LngLat;
  heading: number;
}

interface ClusterGroup {
  id: string;
  lngLat: LngLat;
  count: number;
  /** Member tints, most common first — the cluster's category mix ring. */
  mix: { color: string; count: number }[];
}

/** From this zoom the 3D figures stand on the street; further out the pins alone are clearer. */
const FIGURES_FROM_ZOOM = 13;
/** Lifts a pin clear of the figure under it. */
const PIN_LIFT_PX = -62;
/** Parked trucks sit across the camera, so their side and window face you. */
const PARKED_HEADING = 252;
/** Close enough on arrival for buildings and people to be seen. */
const STREET_ZOOM = 15.3;
const RISE_MS = 650;
const GLIDE_EPSILON = 1e-7;
/** Pins whose screen positions are within this many px collapse into a ClusterPin. */
const CLUSTER_RADIUS_PX = 56;

/** Greedy screen-space grouping — O(n²) is fine at viewport pin counts (tens, not thousands). */
function groupByScreenDistance(
  items: { id: string; lngLat: LngLat; x: number; y: number; tint?: string }[],
): { clusters: ClusterGroup[]; clustered: string[] } {
  const assigned = new Set<string>();
  const clusters: ClusterGroup[] = [];
  const clustered: string[] = [];
  for (const seed of items) {
    if (assigned.has(seed.id)) continue;
    const members = items.filter(
      (m) => !assigned.has(m.id) && Math.hypot(m.x - seed.x, m.y - seed.y) <= CLUSTER_RADIUS_PX,
    );
    if (members.length < 2) continue;
    members.forEach((m) => {
      assigned.add(m.id);
      clustered.push(m.id);
    });
    const lng = members.reduce((s, m) => s + m.lngLat[0], 0) / members.length;
    const lat = members.reduce((s, m) => s + m.lngLat[1], 0) / members.length;
    const tally: Record<string, number> = {};
    for (const m of members) if (m.tint) tally[m.tint] = (tally[m.tint] ?? 0) + 1;
    clusters.push({
      id: members.map((m) => m.id).sort().join('+'),
      lngLat: [lng, lat],
      count: members.length,
      mix: Object.entries(tally)
        .map(([color, count]) => ({ color, count }))
        .sort((a, b) => b.count - a.count),
    });
  }
  return { clusters, clustered };
}

export function Map({
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  markers = [],
  dataLayers = [],
  flyTo,
  focus,
  enhanced = true,
  street = false,
  you,
  onFigureClick,
  onMoveEnd,
  onLoad,
  ariaLabel = 'Map',
  railControls,
  railBottomOffset = 0,
}: MapProps) {
  const theme = useTheme();
  const capability = useMapCapability();
  const scene = street && capability.street;
  const cinematic = scene || (enhanced && capability.tier === 'cinematic');
  const tilted = scene ? STREET_CAMERA : CINEMATIC_CAMERA;
  const reducedRef = useRef(false);
  reducedRef.current = capability.reducedMotion;

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const markerRef = useRef<Record<string, MarkerEntry>>({});
  const clusterMarkerRef = useRef<Record<string, { marker: MapboxMarker; el: HTMLElement }>>({});
  const markersDataRef = useRef<MapMarker[]>([]);
  /** Ids currently added to the GL style, so removals can be reconciled (C-3). */
  const dataLayerIdsRef = useRef<string[]>([]);
  const glideRaf = useRef(0);
  const glideLast = useRef(0);
  const themeModeRef = useRef(theme.mode);
  themeModeRef.current = theme.mode;
  const cinematicRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [pitched, setPitched] = useState(true);
  const pitchedRef = useRef(true);
  pitchedRef.current = pitched;
  const youRef = useRef(you);
  youRef.current = you;
  const onFigureClickRef = useRef(onFigureClick);
  onFigureClickRef.current = onFigureClick;
  /** When each figure first appeared, for its rise. */
  const bornRef = useRef<Record<string, number>>({});
  const riseRaf = useRef(0);
  const swayRef = useRef(1);
  /** The arrival is over; from here the tilt belongs to whoever is holding the map. */
  const settledRef = useRef(false);
  const [clusterInfo, setClusterInfo] = useState<{ clusters: ClusterGroup[]; clustered: string[] }>(
    { clusters: [], clustered: [] },
  );
  const [, force] = useState(0);

  markersDataRef.current = markers;

  /** Recompute overlap clusters from projected screen positions (moveend + markers change). */
  const computeClusters = () => {
    const map = mapRef.current;
    if (!map) return;
    const items = markersDataRef.current.map((m) => {
      const p = map.project(m.lngLat);
      return { id: m.id, lngLat: m.lngLat, x: p.x, y: p.y, tint: m.tint };
    });
    const next = groupByScreenDistance(items);
    setClusterInfo((prev) => {
      const sig = (v: typeof next) =>
        v.clusters
          .map((c) => `${c.id}:${c.count}:${c.mix.map((x) => `${x.color}${x.count}`).join(',')}`)
          .join('|');
      return sig(prev) === sig(next) ? prev : next;
    });
  };
  const computeClustersRef = useRef(computeClusters);
  computeClustersRef.current = computeClusters;

  // Init once per capability resolution (lite → cinematic upgrades remount the canvas once,
  // before any real interaction — capability resolves on first client effect).
  useEffect(() => {
    if (!isMapConfigured || !containerRef.current) return;
    cinematicRef.current = cinematic;
    let cancelled = false;

    void (async () => {
      const mapboxgl = (await import('mapbox-gl')).default;
      if (cancelled || !containerRef.current) return;
      mapboxgl.accessToken = env.mapboxToken!;
      const cam = scene || !cinematic ? FLAT_CAMERA : CINEMATIC_CAMERA;
      const map = new mapboxgl.Map({
        container: containerRef.current,
        style: getMapStyle(themeModeRef.current),
        center,
        zoom,
        pitch: cam.pitch,
        bearing: cam.bearing,
        attributionControl: false,
        dragRotate: cinematic,
        pitchWithRotate: cinematic,
      });
      mapRef.current = map;

      // Persistent: repaints the basemap (and reinstalls cinematic layers) after any style load.
      map.on('style.load', () => {
        if (cancelled) return;
        applyBasemapStyle(map, themeModeRef.current);
        if (cinematicRef.current) {
          installCinematicLayers(map, themeModeRef.current);
        }
        if (scene) drawSceneRef.current();
      });
      if (scene) {
        map.on('zoom', () => drawSceneRef.current());
        map.on('click', FIGURES_LAYER, (e) => {
          const id = e.features?.[0]?.properties?.id as string | undefined;
          if (id && id !== 'you') onFigureClickRef.current?.(id);
        });
        map.on('mouseenter', FIGURES_LAYER, () => (map.getCanvas().style.cursor = 'pointer'));
        map.on('mouseleave', FIGURES_LAYER, () => (map.getCanvas().style.cursor = ''));
      }

      map.on('load', () => {
        if (cancelled) return;
        setReady(true);
        computeClustersRef.current();
        // Arrive from above: the camera leans down into the street as the first pins land.
        if (scene) {
          map.easeTo({ ...STREET_CAMERA, zoom: Math.max(map.getZoom(), STREET_ZOOM), duration: 2200, easing: EASE_DECELERATE });
        }
        onLoad?.();
      });
      map.on('moveend', () => computeClustersRef.current());
      map.on('moveend', () => {
        if (!onMoveEnd) return;
        const c = map.getCenter();
        const b = map.getBounds();
        if (!b) return;
        onMoveEnd({
          center: [c.lng, c.lat],
          zoom: map.getZoom(),
          bounds: { sw: [b.getWest(), b.getSouth()], ne: [b.getEast(), b.getNorth()] },
        });
      });
    })();

    const activeMarkers = markerRef.current;
    const activeClusters = clusterMarkerRef.current;
    return () => {
      cancelled = true;
      cancelAnimationFrame(glideRaf.current);
      glideRaf.current = 0;
      cancelAnimationFrame(riseRaf.current);
      riseRaf.current = 0;
      Object.values(activeMarkers).forEach(({ marker }) => marker.remove());
      Object.values(activeClusters).forEach(({ marker }) => marker.remove());
      markerRef.current = {};
      clusterMarkerRef.current = {};
      mapRef.current?.remove();
      mapRef.current = null;
      setReady(false);
    };
    // Re-init only when the tier resolves; center/zoom/theme have dedicated effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cinematic, scene]);

  // React to theme changes. Both themes share one style URL (the palette carries light/dark), so
  // this is a repaint rather than a `setStyle` teardown — no layer reload, no flash, and the
  // cinematic layers survive instead of needing reinstallation.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    applyBasemapStyle(map, theme.mode);
    if (cinematicRef.current) installCinematicLayers(map, theme.mode);
    if (scene) map.setLight(sunlight(new Date(), theme.mode));
  }, [theme.mode, ready, scene]);

  // Legacy imperative recenter (Serve Near Me / deep-link focus) — now eased.
  useEffect(() => {
    const map = mapRef.current;
    if (ready && flyTo && map) {
      map.easeTo({
        center: flyTo.center,
        ...lean(),
        zoom: scene ? Math.max(flyTo.zoom ?? 0, STREET_ZOOM) : (flyTo.zoom ?? map.getZoom()),
        duration: 900,
        easing: EASE_DECELERATE,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyTo?.nonce, ready]);

  // Focus API: eased center/zoom/padding — padding keeps a selected pin above a bottom sheet.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !focus || !map) return;
    map.easeTo({
      ...(focus.center ? { center: focus.center } : {}),
      ...(focus.padding
        ? { padding: { top: 0, right: 0, bottom: 0, left: 0, ...focus.padding } }
        : {}),
      ...lean(),
      ...(focus.zoom !== undefined ? { zoom: focus.zoom } : {}),
      ...(focus.orbit && scene && pitched
        ? { zoom: Math.max(map.getZoom(), 16.2), bearing: map.getBearing() + 40 }
        : {}),
      duration: focus.orbit && scene ? 1500 : 700,
      easing: EASE_DECELERATE,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.nonce, ready]);

  /**
   * Any camera move interrupts the arrival, which would leave the map half tilted. Until the camera
   * is fully down, every move finishes the job.
   */
  const lean = () => {
    const map = mapRef.current;
    return scene && pitched && map && map.getPitch() < STREET_CAMERA.pitch - 1 && !settledRef.current
      ? { ...STREET_CAMERA, zoom: Math.max(map.getZoom(), STREET_ZOOM) }
      : {};
  };

  /** Stand a figure at every marker that has one, each rising the first time it appears. */
  const drawScene = () => {
    const map = mapRef.current;
    if (!map || !scene) return;
    const show = pitchedRef.current && map.getZoom() >= FIGURES_FROM_ZOOM;
    const now = performance.now();
    const placed: PlacedFigure[] = [];
    let rising = false;
    const riseOf = (id: string) => {
      const start = (bornRef.current[id] ??= now);
      const t = Math.min(1, (now - start) / RISE_MS);
      if (t < 1) rising = true;
      return Math.max(0.02, EASE_DECELERATE(t));
    };
    for (const m of markersDataRef.current) {
      const entry = markerRef.current[m.id];
      if (!entry) continue;
      entry.marker.setOffset([0, m.figure && show ? PIN_LIFT_PX : 0]);
      if (!m.figure || !show) continue;
      placed.push({
        ...m.figure,
        id: m.id,
        lngLat: entry.current,
        heading: entry.heading,
        rise: riseOf(m.id),
        sway: swayRef.current,
      });
    }
    const here = youRef.current;
    if (show && here) {
      placed.push({ kind: 'you', id: 'you', color: '#1650C4', lngLat: here, heading: 0, rise: riseOf('you'), sway: 2.6 + swayRef.current });
    }
    try {
      drawStreetScene(map, placed);
    } catch {
      /* the style is mid-reload; its load event draws again */
    }
    if (rising && !riseRaf.current) {
      riseRaf.current = requestAnimationFrame(() => {
        riseRaf.current = 0;
        drawSceneRef.current();
      });
    }
  };
  const drawSceneRef = useRef(drawScene);
  drawSceneRef.current = drawScene;

  // A line of people shifts its weight now and then. Only while someone can see it.
  useEffect(() => {
    if (!ready || !scene) return;
    const settle = window.setTimeout(() => (settledRef.current = true), 4000);
    let raf = 0;
    const shift = () => {
      const people = Boolean(youRef.current) || markersDataRef.current.some((m) => m.figure?.queue);
      if (document.hidden || !people || !pitchedRef.current) return;
      const from = swayRef.current;
      const to = from > 0 ? -1 : 1;
      const start = performance.now();
      let last = 0;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 900);
        swayRef.current = from + (to - from) * EASE_DECELERATE(t);
        // Twenty redraws a second is plenty for a shift of weight, and easy on a phone's battery.
        if (t === 1 || now - last > 50) {
          last = now;
          drawSceneRef.current();
        }
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const id = window.setInterval(shift, 3500);
    return () => {
      window.clearTimeout(settle);
      window.clearInterval(id);
      cancelAnimationFrame(raf);
    };
  }, [ready, scene]);

  useEffect(() => {
    if (ready) drawSceneRef.current();
  }, [ready, you, pitched]);

  /** Glide loop: ease every marker toward its target; stops itself when all are settled. */
  const startGlide = () => {
    if (glideRaf.current) return;
    glideLast.current = performance.now();
    const step = (now: number) => {
      glideRaf.current = 0;
      const dt = Math.min(0.1, (now - glideLast.current) / 1000);
      glideLast.current = now;
      let moving = false;
      for (const entry of Object.values(markerRef.current)) {
        const [cx, cy] = entry.current;
        const [tx, ty] = entry.target;
        const dx = tx - cx;
        const dy = ty - cy;
        if (Math.abs(dx) < GLIDE_EPSILON && Math.abs(dy) < GLIDE_EPSILON) {
          if (cx !== tx || cy !== ty) {
            entry.current = entry.target;
            entry.marker.setLngLat(entry.target);
          }
          continue;
        }
        // Exponential smoothing ≈ 300ms to close 80% of the gap — reads as driving, not lag.
        const f = 1 - Math.exp(-dt * 5.5);
        entry.current = [cx + dx * f, cy + dy * f];
        entry.marker.setLngLat(entry.current);
        moving = true;
      }
      if (moving) drawSceneRef.current();
      if (moving) glideRaf.current = requestAnimationFrame(step);
    };
    glideRaf.current = requestAnimationFrame(step);
  };

  // Reconcile markers by id; position updates glide (or snap under reduced motion).
  // Pins that belong to an overlap cluster are removed — the ClusterPin represents them.
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    let changed = false;
    const clusteredIds = new Set(clusterInfo.clustered);
    const visible = markers.filter((m) => !clusteredIds.has(m.id));

    void (async () => {
      const mapboxgl = (await import('mapbox-gl')).default;
      const map = mapRef.current;
      if (!map) return;
      const next = new Set(visible.map((m) => m.id));
      const registry = markerRef.current;

      for (const [id, entry] of Object.entries(registry)) {
        if (!next.has(id)) {
          entry.marker.remove();
          delete registry[id];
          changed = true;
        }
      }
      let needsGlide = false;
      for (const m of visible) {
        const existing = registry[m.id];
        if (existing) {
          if (existing.target[0] !== m.lngLat[0] || existing.target[1] !== m.lngLat[1]) {
            existing.heading = headingBetween(existing.current, m.lngLat);
            existing.target = m.lngLat;
            if (reducedRef.current) {
              existing.current = m.lngLat;
              existing.marker.setLngLat(m.lngLat);
            } else {
              needsGlide = true;
            }
          }
          // Status can flip on a live pin (driving → away) without the pin moving — keep its
          // stacking in sync so a newly-closed vendor drops beneath the live ones (§9.3).
          existing.el.style.zIndex = String(m.priority ?? 0);
        } else {
          const el = document.createElement('div');
          el.style.zIndex = String(m.priority ?? 0);
          const marker = new mapboxgl.Marker({ element: el }).setLngLat(m.lngLat).addTo(map);
          registry[m.id] = { marker, el, current: m.lngLat, target: m.lngLat, heading: PARKED_HEADING };
          changed = true;
        }
      }
      if (needsGlide) startGlide();
      drawSceneRef.current();
      if (changed) force((n) => n + 1);
    })();
    // Also re-cluster when the pin set itself changes (moveend won't fire for data updates).
    computeClustersRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markers, ready, clusterInfo]);

  // Reconcile cluster markers by cluster id; clicking zooms in until the group separates.
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    let changed = false;

    void (async () => {
      const mapboxgl = (await import('mapbox-gl')).default;
      const map = mapRef.current;
      if (!map) return;
      // NB: `new Map()` would resolve to this component (name shadowing) — use a Set of ids.
      const nextIds = new Set(clusterInfo.clusters.map((c) => c.id));
      const registry = clusterMarkerRef.current;

      for (const [id, entry] of Object.entries(registry)) {
        if (!nextIds.has(id)) {
          entry.marker.remove();
          delete registry[id];
          changed = true;
        }
      }
      for (const c of clusterInfo.clusters) {
        const existing = registry[c.id];
        if (existing) {
          existing.marker.setLngLat(c.lngLat);
        } else {
          const el = document.createElement('div');
          const marker = new mapboxgl.Marker({ element: el }).setLngLat(c.lngLat).addTo(map);
          registry[c.id] = { marker, el };
          changed = true;
        }
      }
      if (changed) force((n) => n + 1);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clusterInfo, ready]);

  /**
   * C-3 — reconcile GL data layers.
   *
   * Sources are updated in place with `setData` rather than being torn down and re-added: a
   * remove/add cycle makes the heat layer blink on every poll, which reads as a rendering fault
   * rather than as data refreshing.
   *
   * Runs on `style.load` too, because `setStyle`/theme repaints drop custom sources — without the
   * `ready` dependency the layer would silently vanish the first time someone flips the theme.
   */
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;

    const toFeature = (p: MapDataLayer['points'][number]) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: p.lngLat },
      properties: { weight: p.weight ?? 1, ...(p.properties ?? {}) },
    });

    const activeIds = new Set(dataLayers.map((l) => l.id));
    // Drop layers that are gone from the prop entirely.
    for (const id of dataLayerIdsRef.current) {
      if (activeIds.has(id)) continue;
      if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource(id)) map.removeSource(id);
    }
    dataLayerIdsRef.current = [...activeIds];

    for (const layer of dataLayers) {
      const data = {
        type: 'FeatureCollection' as const,
        features: layer.points.map(toFeature),
      };
      const existing = map.getSource(layer.id);
      if (existing && 'setData' in existing) {
        (existing as { setData: (d: unknown) => void }).setData(data);
      } else {
        map.addSource(layer.id, { type: 'geojson', data } as never);
      }

      if (!map.getLayer(layer.id)) {
        map.addLayer(
          {
            id: layer.id,
            type: layer.type,
            source: layer.id,
            paint: layer.paint,
          } as never,
          // Only pass beforeId when that layer really exists — Mapbox throws otherwise, and the
          // basemap's layer names differ between styles.
          layer.beforeId && map.getLayer(layer.beforeId) ? layer.beforeId : undefined,
        );
      }
      map.setLayoutProperty(
        layer.id,
        'visibility',
        layer.visible === false ? 'none' : 'visible',
      );
    }
  }, [dataLayers, ready]);

  const expandCluster = (c: ClusterGroup) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      center: c.lngLat,
      zoom: Math.min(map.getZoom() + 2.2, 17),
      duration: 600,
      easing: EASE_DECELERATE,
      essential: true, // explicit user action
    });
  };

  const togglePitch = () => {
    const map = mapRef.current;
    if (!map) return;
    const next = !pitched;
    setPitched(next);
    const cam = next ? tilted : FLAT_CAMERA;
    map.easeTo({
      pitch: cam.pitch,
      bearing: cam.bearing,
      duration: 700,
      easing: EASE_DECELERATE,
      essential: true, // explicit user action — animate even under reduced motion
    });
  };

  if (!isMapConfigured) {
    return (
      <Placeholder role="img" aria-label={`${ariaLabel} (map token not configured)`}>
        <EmptyState
          icon={<MapIcon size={28} strokeWidth={1.75} />}
          title="Map preview"
          description="Set NEXT_PUBLIC_MAPBOX_TOKEN to render the live basemap. The pin layer + realtime wiring work regardless."
        />
      </Placeholder>
    );
  }

  return (
    <>
      {/* Inline geometry: mapbox-gl.css's `.mapboxgl-map { position: relative }` can beat a
          class rule in the cascade and collapse the canvas (proven in LP-2) — inline always wins. */}
      <Container
        ref={containerRef}
        aria-label={ariaLabel}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />
      {ready ? (
        <Rail
          role="toolbar"
          aria-label="Map controls"
          aria-orientation="vertical"
          style={{ bottom: `calc(${railBottomOffset + 16}px + env(safe-area-inset-bottom, 0px))` }}
        >
          <RailButton
            type="button"
            aria-label="Zoom in"
            onClick={() => mapRef.current?.zoomIn({ duration: reducedRef.current ? 0 : 250 })}
          >
            <Plus size={18} strokeWidth={2} aria-hidden />
          </RailButton>
          <RailButton
            type="button"
            aria-label="Zoom out"
            onClick={() => mapRef.current?.zoomOut({ duration: reducedRef.current ? 0 : 250 })}
          >
            <Minus size={18} strokeWidth={2} aria-hidden />
          </RailButton>
          {cinematic ? (
            <RailButton
              type="button"
              aria-pressed={pitched}
              aria-label={pitched ? 'Switch to 2D map' : 'Switch to 3D map'}
              onClick={togglePitch}
            >
              <RailText>{pitched ? '2D' : '3D'}</RailText>
            </RailButton>
          ) : null}
          {railControls}
        </Rail>
      ) : null}
      {markers.map((m) => {
        const entry = markerRef.current[m.id];
        return entry ? createPortal(m.node, entry.el) : null;
      })}
      {clusterInfo.clusters.map((c) => {
        const entry = clusterMarkerRef.current[c.id];
        return entry
          ? createPortal(
              <ClusterPin count={c.count} mix={c.mix} onClick={() => expandCluster(c)} />,
              entry.el,
            )
          : null;
      })}
    </>
  );
}

const Container = styled.div`
  .mapboxgl-canvas {
    outline: none;
  }
`;

/**
 * The control rail (master spec §5.2): one glass column at the bottom right, above the sheet, so
 * every map-level control is in one predictable place with a 44px target.
 */
const Rail = styled.div`
  position: absolute;
  right: 12px;
  z-index: 10;
  display: grid;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid ${({ theme }) => theme.color.line2};
  background: color-mix(in srgb, ${({ theme }) => theme.color.surfaceRaised} 82%, transparent);
  backdrop-filter: blur(16px) saturate(1.4);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);
  box-shadow: ${({ theme }) => theme.color.shadow};
  transition: bottom ${({ theme }) => theme.motion.standard}ms ${({ theme }) => theme.motion.easeOut};

  & > * + * {
    border-top: 1px solid ${({ theme }) => theme.color.line};
  }
  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    background: ${({ theme }) => theme.color.surfaceRaised};
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/** Exported so a screen's own rail buttons (locate, layers) match the map's exactly. */
export const RailButton = styled.button`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.color.textPrimary};
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.color.surfaceRaised2};
  }
  &[aria-pressed='true'] {
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.accentSecondary};
    outline-offset: -2px;
  }
`;

const RailText = styled.span`
  font-size: 13px;
  font-weight: 800;
`;

const Placeholder = styled.div`
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background:
    radial-gradient(60% 60% at 50% 30%, ${({ theme }) => theme.color.surfaceRaised2}, transparent),
    ${({ theme }) => theme.color.surfaceBase};
`;
