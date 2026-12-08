import {
  AspectKey,
  BlendMode,
  DitherPaletteKey,
  PaletteKey,
  PixelMemoryPaletteKey,
} from '../types/studio';

export interface MainPalette {
  key: PaletteKey;
  name: string;
  bg: string;
  primary: string;
  accent: string;
}

export const MAIN_PALETTES: Record<PaletteKey, MainPalette> = {
  cyan: {
    key: 'cyan',
    name: 'ARCHIVE CYAN',
    bg: '#071014',
    primary: '#64dfe6',
    accent: '#d9ff3f',
  },
  solar: {
    key: 'solar',
    name: 'SOLAR TRACE',
    bg: '#14100b',
    primary: '#ffac3d',
    accent: '#ff5d38',
  },
  mono: {
    key: 'mono',
    name: 'MONO SCHEMATIC',
    bg: '#0a0a0a',
    primary: '#979991',
    accent: '#ffffff',
  },
  violet: {
    key: 'violet',
    name: 'VIOLET DEPTH',
    bg: '#0e0915',
    primary: '#b583ff',
    accent: '#ff8bd7',
  },
};

export interface DitherPalette {
  key: DitherPaletteKey;
  name: string;
  ink: string;
  paper: string;
}

export const DITHER_PALETTES: Record<DitherPaletteKey, DitherPalette> = {
  cobalt: { key: 'cobalt', name: 'COBALT PAPER', ink: '#2446e8', paper: '#f3f0e7' },
  electric: { key: 'electric', name: 'ELECTRIC COBALT', ink: '#243cdd', paper: '#fafafa' },
  cyan: { key: 'cyan', name: 'CYAN PRINT', ink: '#00a6c8', paper: '#f4f5ed' },
  forest: { key: 'forest', name: 'FOREST INK', ink: '#08704f', paper: '#f1efe4' },
  red: { key: 'red', name: 'SIGNAL RED', ink: '#ef3d2f', paper: '#fff1df' },
  mono: { key: 'mono', name: 'MONO PRESS', ink: '#101417', paper: '#f2efe6' },
};

export interface PixelMemoryPalette {
  key: PixelMemoryPaletteKey;
  name: string;
  ink: string;
  paper: string;
  accent: string;
}

export const PIXEL_MEMORY_PALETTES: Record<PixelMemoryPaletteKey, PixelMemoryPalette> = {
  cobalt: { key: 'cobalt', name: 'COBALT MEMORY', ink: '#243ee4', paper: '#f3f0e8', accent: '#ff5d38' },
  cyan: { key: 'cyan', name: 'ARCHIVE CYAN', ink: '#102a31', paper: '#dff4ef', accent: '#36d6dc' },
  signal: { key: 'signal', name: 'SIGNAL PAPER', ink: '#17191f', paper: '#f1aa72', accent: '#f5eee0' },
  mono: { key: 'mono', name: 'MONO RECORD', ink: '#101214', paper: '#f1f2ef', accent: '#9b9f98' },
};

export const BLEND_MODES: { value: BlendMode; label: string }[] = [
  { value: 'source-over', label: 'NORMAL' },
  { value: 'screen', label: 'SCREEN' },
  { value: 'multiply', label: 'MULTIPLY' },
  { value: 'overlay', label: 'OVERLAY' },
  { value: 'soft-light', label: 'SOFT LIGHT' },
  { value: 'hard-light', label: 'HARD LIGHT' },
  { value: 'color-dodge', label: 'COLOR DODGE' },
  { value: 'color-burn', label: 'COLOR BURN' },
  { value: 'lighten', label: 'LIGHTEN' },
  { value: 'darken', label: 'DARKEN' },
  { value: 'difference', label: 'DIFFERENCE' },
  { value: 'exclusion', label: 'EXCLUSION' },
  { value: 'luminosity', label: 'LUMINOSITY' },
];

export const ASPECT_PRESETS: Record<
  AspectKey,
  { label: string; short: string; width: number; height: number; displayWidth: number; displayHeight: number }
> = {
  portrait: { label: 'PORTRAIT 4:5', short: 'PORTRAIT 4:5', width: 720, height: 900, displayWidth: 1080, displayHeight: 1350 },
  story: { label: 'STORY 9:16', short: 'STORY 9:16', width: 720, height: 1280, displayWidth: 810, displayHeight: 1440 },
  square: { label: 'SQUARE 1:1', short: 'SQUARE 1:1', width: 900, height: 900, displayWidth: 1080, displayHeight: 1080 },
  wide: { label: 'WIDE 16:9', short: 'WIDE 16:9', width: 1280, height: 720, displayWidth: 1920, displayHeight: 1080 },
};
