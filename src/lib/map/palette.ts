/**
 * Basemap palettes (MAP_REDESIGN_SPECIFICATION §3.2 "Paper" / §3.4 "Ink").
 *
 * These replace the washed-out `light-v11` / `dark-v11` backdrops, which Mapbox ships deliberately
 * low-contrast as a substrate for data overlays — land `#F8F8F8` against residential road `#FFFFFF`
 * is 1.07:1, and road labels near `#8C8C8C` land at 2.6:1, under the WCAG large-text floor. Used as
 * a wayfinding basemap they read as permanently faded, which is exactly the reported symptom.
 *
 * The light palette's central trick: land is warm off-white and roads are pure white, so the *fill*
 * contrast stays low by design and the road **casing** carries legibility. This is how a near-white
 * map stays readable (cf. Apple Maps); widening the casings matters far more than darkening fills.
 * Dark mode inverts it — land is darker than road fill, so fill carries hierarchy and casing is
 * nearly vestigial. Do not mirror the light-mode casing weights into Ink.
 */
import type { ThemeMode } from '@/styles/tokens';

export interface BasemapPalette {
  land: string;
  landcover: string;
  park: string;
  water: string;
  waterLabel: string;
  waterLabelHalo: string;
  building: string;
  buildingOutline: string;
  buildingExtrusion: string;
  /** Road fills, ordered by hierarchy. */
  motorway: string;
  motorwayCase: string;
  primary: string;
  primaryCase: string;
  secondary: string;
  secondaryCase: string;
  residential: string;
  residentialCase: string;
  path: string;
  rail: string;
  adminBoundary: string;
  /** Label inks. */
  labelCountry: string;
  labelCity: string;
  labelDistrict: string;
  labelStreet: string;
  labelPoi: string;
  /** One halo color per theme — a constant local background behind every glyph. */
  halo: string;
  haloSoft: string;
  /** Fog + extrusion tints handed to the cinematic kit so both stay in one palette. */
  fog: string;
  fogHorizon: string;
}

const PAPER: BasemapPalette = {
  land: '#F4F2ED',
  landcover: '#EAEFE6',
  park: '#E2EDDD',
  water: '#C3D9E8',
  waterLabel: '#40728F',
  waterLabelHalo: '#DDEBF5',
  building: '#EAE7E0',
  buildingOutline: '#DCD8CF',
  buildingExtrusion: '#DCD3C3',
  motorway: '#FFD79A',
  motorwayCase: '#E8B25C',
  primary: '#FFFFFF',
  primaryCase: '#D6D1C6',
  secondary: '#FFFFFF',
  secondaryCase: '#DFDAD0',
  residential: '#FCFBF8',
  residentialCase: '#E7E2D8',
  path: '#EDE9E1',
  rail: '#D3CEC4',
  adminBoundary: '#CFC9BE',
  labelCountry: '#6B675E',
  labelCity: '#232220',
  labelDistrict: '#3A3833',
  labelStreet: '#54514A',
  labelPoi: '#5C594F',
  halo: '#FFFFFF',
  haloSoft: '#F4F2ED',
  fog: '#F4F2ED',
  fogHorizon: '#CBD9F0',
};

/**
 * Ink, lifted toward navy (master spec §5.2) so the dark map matches the Bright Night surfaces
 * instead of sitting under them as a black slab. Relative steps between land, roads and casings
 * are kept, so the hierarchy reads the same.
 */
const INK: BasemapPalette = {
  land: '#131C2E',
  landcover: '#15222B',
  park: '#172B25',
  water: '#0B1A2E',
  waterLabel: '#6E93AB',
  waterLabelHalo: '#0B1A2E',
  building: '#1B2638',
  buildingOutline: '#26324A',
  buildingExtrusion: '#30415F',
  motorway: '#4A4335',
  motorwayCase: '#6B5F45',
  primary: '#33405A',
  primaryCase: '#43516D',
  secondary: '#2D3A52',
  secondaryCase: '#3A4862',
  residential: '#26324A',
  residentialCase: '#303D57',
  path: '#26324A',
  rail: '#2E3A52',
  adminBoundary: '#44506A',
  labelCountry: '#8A909C',
  labelCity: '#F0F2F6',
  labelDistrict: '#D6DAE2',
  labelStreet: '#A8ADB8',
  labelPoi: '#949AA6',
  halo: '#131C2E',
  haloSoft: '#0D1422',
  fog: '#131C2E',
  fogHorizon: '#1B3257',
};

export const BASEMAP_PALETTES: Record<ThemeMode, BasemapPalette> = {
  light: PAPER,
  dark: INK,
};

export function getBasemapPalette(mode: ThemeMode): BasemapPalette {
  return BASEMAP_PALETTES[mode];
}

/**
 * Generic POI classes suppressed because StreetServes renders these categories as its own pins
 * (§3.5). Without this every coffee pin sits beside a Mapbox coffee icon and the map reads as
 * duplicated — the most visible source of marker-field noise after pin LOD.
 */
export const SUPPRESSED_POI_CLASSES = [
  'restaurant',
  'fast_food',
  'cafe',
  'bakery',
  'bar',
  'grocery',
  'food_and_drink',
  'food_and_drink_stores',
  // Mapbox Streets v8 spells retail `shop`; `shopping` is carried as a defensive alias in case a
  // future tileset revision renames it. Verified against a live render — `shopping` alone was
  // silently matching nothing.
  'shop',
  'shopping',
  'clothing_store',
  'convenience',
] as const;
