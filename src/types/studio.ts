export type StudioMode = 'pro' | 'easy';
export type RoutePage = 'studio' | 'manual' | 'privacy' | 'case-study';

export type PaletteKey = 'cyan' | 'solar' | 'mono' | 'violet';
export type PrimitiveType = 'circle' | 'square' | 'diamond' | 'cross' | 'bracket' | 'mixed';
export type ConnectionMode = 'proximity' | 'triangulate' | 'contour' | 'radial' | 'orthogonal' | 'hybrid';
export type MotionMode =
  | 'none'
  | 'drift'
  | 'pulse'
  | 'scan'
  | 'parallax'
  | 'assemble'
  | 'orbit'
  | 'wave'
  | 'glitch'
  | 'auto';
export type ColorMode = 'source' | 'hybrid' | 'duotone';
export type BlendMode =
  | 'source-over'
  | 'screen'
  | 'multiply'
  | 'overlay'
  | 'soft-light'
  | 'hard-light'
  | 'color-dodge'
  | 'color-burn'
  | 'lighten'
  | 'darken'
  | 'difference'
  | 'exclusion'
  | 'luminosity';

export type ContourStyle = 'topographic' | 'engraving';
export type ObjectFocus = 'off' | 'emphasize' | 'protect' | 'only';
export type PersonMode = 'off' | 'silhouette' | 'pose' | 'face' | 'full';
export type FaceGuard = 'off' | 'reduce' | 'exclude';
export type GridProgram = 'measure' | 'editorial' | 'fragment' | 'data';
export type CurtainDirection = 'down' | 'up' | 'both';
export type WindowTreatment = 'halftone' | 'engrave' | 'source';
export type DitherAlgorithm = 'atkinson' | 'floyd-steinberg' | 'bayer' | 'blue-noise';
export type DitherPaletteKey = 'cobalt' | 'electric' | 'cyan' | 'forest' | 'red' | 'mono';
export type PixelMemoryStyle = 'archive' | 'echo' | 'glyph';
export type PixelMemoryPaletteKey = 'cobalt' | 'cyan' | 'signal' | 'mono';
export type AspectKey = 'portrait' | 'story' | 'square' | 'wide';

export interface StudioSettings {
  // Contour Studio
  contourField: boolean;
  contourStyle: ContourStyle;
  contourLevels: number;
  contourDetail: number;
  contourOpacity: number;
  contourDrift: number;
  artworkFrame: boolean;

  // Subjects / Object
  objectFocus: ObjectFocus;
  objectStrength: number;
  objectConfidence: number;
  objectLabels: boolean;
  objectTarget: 'largest' | 'all';
  objectMaterial: 'look' | 'outline';
  objectCellSize: number;

  // Field Extraction
  density: number;
  threshold: number;
  pointRadius: number;

  // Shape System
  shapeMin: number;
  shapeMax: number;
  featureSizing: number;
  sizeVariation: number;
  sizeHierarchy: number;
  shapeStroke: number;

  // Connections
  connection: number;
  edgeConfidence: number;
  lineWeight: number;

  // Surface
  scanlines: number;
  grain: number;
  baseOpacity: number;
  overlayOpacity: number;
  motionSpeed: number;

  // Signal Layers
  nodeShapes: boolean;
  network: boolean;
  circles: boolean;
  chain: boolean;
  chainCount: number;
  chainAngle: number;
  chainRadius: number;
  chainRatio: number;
  chainIntersections: boolean;
  labels: boolean;

  // Grid System
  grid: boolean;
  gridProgram: GridProgram;
  gridModules: number;
  gridVariation: number;
  gridAdherence: number;
  gridGap: number;
  gridNegativeSpace: number;
  gridMotion: number;
  gridOpacity: number;

  // Source Transforms
  spectralCurtain: boolean;
  curtainDirection: CurtainDirection;
  curtainDensity: number;
  curtainLength: number;
  curtainOpacity: number;

  portraitWindow: boolean;
  windowTreatment: WindowTreatment;
  windowWidth: number;
  windowBlur: number;
  windowTexture: number;

  // Dither Print
  ditherPrint: boolean;
  ditherAlgorithm: DitherAlgorithm;
  ditherCellSize: number;
  ditherThreshold: number;
  ditherContrast: number;
  ditherEdgePreserve: number;
  ditherPalette: DitherPaletteKey;
  ditherInvert: boolean;
  ditherOpacity: number;
  ditherBlend: BlendMode;
  ditherMotion: number;

  // Pixel Memory
  pixelMemory: boolean;
  pixelMemoryStyle: PixelMemoryStyle;
  pixelMemoryCellSize: number;
  pixelMemoryThreshold: number;
  pixelMemoryFeedback: number;
  pixelMemoryWindows: number;
  pixelMemoryEntropy: number;
  pixelMemoryOpacity: number;
  pixelMemoryPalette: PixelMemoryPaletteKey;

  // Person Fit Debug
  faceFieldDebug: boolean;
}

export interface AudioConfig {
  reactive: boolean;
  includeInMp4: boolean;
  bpm: number;
  beatOffset: number;
  syncStrength: number;
  bassGain: number;
  midGain: number;
  highGain: number;
}

export interface LookState {
  presetId: string;
  settings: StudioSettings;
  paletteKey: PaletteKey;
  primitive: PrimitiveType;
  connectionMode: ConnectionMode;
  motion: MotionMode;
  colorMode: ColorMode;
  blendMode: BlendMode;
  personMode: PersonMode;
  faceGuard: FaceGuard;
  seed: number;
  motionAmount: number;
  personStrength: number;
  faceGuardSize: number;
  faceGuardFeather: number;
  aspectKey: AspectKey;
  recordDuration: 3 | 5 | 8 | 10 | 12;
  freezeStillFrame: boolean;
  audio: AudioConfig;
}

export interface LookDocument {
  format: 'dash.look';
  version: 1;
  name: string;
  look: Omit<LookState, 'presetId' | 'aspectKey' | 'recordDuration' | 'freezeStillFrame'>;
}

export interface CustomPresetRecord {
  id: string;
  name: string;
  createdAt: string;
  document: LookDocument;
}

export interface PresetDefinition {
  id: string;
  label: string;
  requiresSubjects?: boolean;
  patch: Partial<Omit<LookState, 'settings'>> & {
    settings?: Partial<StudioSettings>;
  };
}

export interface SourceItem {
  id: string;
  label: string;
  credit: string;
  kind: 'still' | 'video';
  width: number;
  height: number;
  imageUrl?: string;
}
