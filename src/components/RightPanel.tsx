import React, { useRef, useState } from 'react';
import {
  ASPECT_PRESETS,
  BLEND_MODES,
  DITHER_PALETTES,
  MAIN_PALETTES,
  PIXEL_MEMORY_PALETTES,
} from '../data/palettes';
import {
  AspectKey,
  BlendMode,
  ColorMode,
  DitherPaletteKey,
  FaceGuard,
  LookState,
  MotionMode,
  PaletteKey,
  PersonMode,
  PixelMemoryPaletteKey,
  RoutePage,
  StudioSettings,
} from '../types/studio';
import { AccordionSection, SelectControl, SliderControl, ToggleRow } from './StudioControls';

interface RightPanelProps {
  look: LookState;
  audioName: string | null;
  audioPlaying: boolean;
  onUpdateLook: (patch: Partial<LookState>) => void;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onUpdateAudio: (patch: Partial<LookState['audio']>) => void;
  onUploadAudio: (file: File) => void;
  onToggleAudioPlay: () => void;
  onOpenShare: () => void;
  onExportPng: () => void;
  onExportVideo: () => void;
  onNavigate: (page: RoutePage) => void;
}

export const RightPanel: React.FC<RightPanelProps> = ({
  look,
  audioName,
  audioPlaying,
  onUpdateLook,
  onUpdateSettings,
  onUpdateAudio,
  onUploadAudio,
  onToggleAudioPlay,
  onOpenShare,
  onExportPng,
  onExportVideo,
  onNavigate,
}) => {
  const { settings } = look;
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({
    subjects: false,
    person: false,
    layers: false,
    grid: false,
    transforms: false,
    dither: false,
    memory: false,
    chain: false,
    color: false,
    audio: false,
    motion: false,
    output: true,
  });

  const toggle = (k: string) => setOpen((s) => ({ ...s, [k]: !s[k] }));

  return (
    <aside className="right-panel">
      <AccordionSection
        title="SUBJECTS / OBJECT"
        meta={settings.objectFocus === 'off' ? 'OFF' : settings.objectFocus.toUpperCase()}
        metaActive={settings.objectFocus !== 'off'}
        open={open.subjects}
        onToggle={() => toggle('subjects')}
      >
        <SelectControl
          label="OBJECT COMPOSITION"
          value={settings.objectFocus}
          options={[
            { value: 'off', label: 'OFF' },
            { value: 'emphasize', label: 'EMPHASIZE' },
            { value: 'protect', label: 'PROTECT' },
            { value: 'only', label: 'OBJECT ONLY' },
          ]}
          onChange={(v) => onUpdateSettings({ objectFocus: v as StudioSettings['objectFocus'] })}
        />
        <SliderControl
          label="SUBJECT STRENGTH"
          value={settings.objectStrength}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ objectStrength: v })}
        />
        <SliderControl
          label="DETECTION CONFIDENCE"
          value={settings.objectConfidence}
          min={20}
          max={85}
          unit="%"
          onChange={(v) => onUpdateSettings({ objectConfidence: v })}
        />
        <ToggleRow
          label="OBJECT ANNOTATIONS"
          checked={settings.objectLabels}
          onChange={(v) => onUpdateSettings({ objectLabels: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="06 / PERSON FIT"
        meta={look.personMode.toUpperCase()}
        metaActive={look.personMode !== 'off'}
        open={open.person}
        onToggle={() => toggle('person')}
      >
        <SelectControl
          label="DETECTION MODE"
          value={look.personMode}
          options={[
            { value: 'off', label: 'OFF' },
            { value: 'silhouette', label: 'SILHOUETTE' },
            { value: 'pose', label: 'POSE RIG' },
            { value: 'face', label: 'FACE MESH' },
            { value: 'full', label: 'FULL PERSON' },
          ]}
          onChange={(v) => onUpdateLook({ personMode: v as PersonMode })}
        />
        <SliderControl
          label="FIT STRENGTH"
          value={look.personStrength}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateLook({ personStrength: v })}
        />
        <SelectControl
          label="FACE FIELD / MESH TOPOLOGY"
          value={look.faceGuard}
          options={[
            { value: 'off', label: 'OFF' },
            { value: 'reduce', label: 'REDUCE' },
            { value: 'exclude', label: 'EXCLUDE' },
          ]}
          onChange={(v) => onUpdateLook({ faceGuard: v as FaceGuard })}
        />
        <SliderControl
          label="PROTECTION AREA"
          value={look.faceGuardSize}
          min={100}
          max={135}
          unit="%"
          onChange={(v) => onUpdateLook({ faceGuardSize: v })}
        />
        <SliderControl
          label="TOPOLOGY SPREAD"
          value={look.faceGuardFeather}
          min={0}
          max={28}
          onChange={(v) => onUpdateLook({ faceGuardFeather: v })}
        />
        <ToggleRow
          label="FACE FIELD DEBUG"
          checked={settings.faceFieldDebug}
          onChange={(v) => onUpdateSettings({ faceFieldDebug: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="07 / SIGNAL LAYERS"
        meta="11"
        open={open.layers}
        onToggle={() => toggle('layers')}
      >
        <ToggleRow
          label="GEOMETRY NODES"
          checked={settings.nodeShapes}
          onChange={(v) => onUpdateSettings({ nodeShapes: v })}
        />
        <ToggleRow
          label="EDGE LINK GRAPH"
          checked={settings.network}
          onChange={(v) => onUpdateSettings({ network: v })}
        />
        <ToggleRow
          label="ANCHOR MOTIFS"
          checked={settings.circles}
          onChange={(v) => onUpdateSettings({ circles: v })}
        />
        <ToggleRow
          label="CIRCLE CHAIN"
          checked={settings.chain}
          onChange={(v) => onUpdateSettings({ chain: v })}
        />
        <ToggleRow
          label="CHAIN INTERSECTIONS"
          checked={settings.chainIntersections}
          onChange={(v) => onUpdateSettings({ chainIntersections: v })}
        />
        <ToggleRow
          label="NODE LABELS"
          checked={settings.labels}
          onChange={(v) => onUpdateSettings({ labels: v })}
        />
        <ToggleRow
          label="GRID SYSTEM"
          checked={settings.grid}
          onChange={(v) => onUpdateSettings({ grid: v })}
        />
        <ToggleRow
          label="SPECTRAL CURTAIN"
          checked={settings.spectralCurtain}
          onChange={(v) => onUpdateSettings({ spectralCurtain: v })}
        />
        <ToggleRow
          label="PORTRAIT WINDOW"
          checked={settings.portraitWindow}
          onChange={(v) => onUpdateSettings({ portraitWindow: v })}
        />
        <ToggleRow
          label="DITHER PRINT"
          checked={settings.ditherPrint}
          onChange={(v) => onUpdateSettings({ ditherPrint: v })}
        />
        <ToggleRow
          label="PIXEL MEMORY"
          checked={settings.pixelMemory}
          onChange={(v) => onUpdateSettings({ pixelMemory: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="07B / GRID SYSTEM"
        meta={settings.grid ? settings.gridProgram.toUpperCase() : 'OFF'}
        metaActive={settings.grid}
        open={open.grid}
        onToggle={() => toggle('grid')}
      >
        <ToggleRow
          label="GRID SYSTEM"
          checked={settings.grid}
          onChange={(v) => onUpdateSettings({ grid: v })}
        />
        <SelectControl
          label="GRID PROGRAM"
          value={settings.gridProgram}
          options={[
            { value: 'measure', label: 'MEASURE / DRAFTING GRID' },
            { value: 'editorial', label: 'EDITORIAL / NEGATIVE SPACE' },
            { value: 'fragment', label: 'FRAGMENT / BROKEN MODULES' },
            { value: 'data', label: 'DATA / SIGNAL INDEX' },
          ]}
          onChange={(v) => onUpdateSettings({ gridProgram: v as StudioSettings['gridProgram'] })}
        />
        <SliderControl
          label="MODULE COUNT"
          value={settings.gridModules}
          min={4}
          max={28}
          onChange={(v) => onUpdateSettings({ gridModules: v })}
        />
        <SliderControl
          label="CELL VARIATION"
          value={settings.gridVariation}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ gridVariation: v })}
        />
        <SliderControl
          label="GUTTER @1080"
          value={settings.gridGap}
          min={0}
          max={20}
          unit="px"
          onChange={(v) => onUpdateSettings({ gridGap: v })}
        />
        <SliderControl
          label="NEGATIVE SPACE"
          value={settings.gridNegativeSpace}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ gridNegativeSpace: v })}
        />
        <SliderControl
          label="GRID MOTION"
          value={settings.gridMotion}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ gridMotion: v })}
        />
        <SliderControl
          label="GRID OPACITY"
          value={settings.gridOpacity}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ gridOpacity: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="08 / SOURCE TRANSFORMS"
        meta={settings.spectralCurtain || settings.portraitWindow ? 'ON' : 'OFF'}
        metaActive={settings.spectralCurtain || settings.portraitWindow}
        open={open.transforms}
        onToggle={() => toggle('transforms')}
      >
        <ToggleRow
          label="SPECTRAL CURTAIN"
          checked={settings.spectralCurtain}
          onChange={(v) => onUpdateSettings({ spectralCurtain: v })}
        />
        <SelectControl
          label="CURTAIN DIRECTION"
          value={settings.curtainDirection}
          options={[
            { value: 'down', label: 'DOWN' },
            { value: 'up', label: 'UP' },
            { value: 'both', label: 'BOTH' },
          ]}
          onChange={(v) =>
            onUpdateSettings({ curtainDirection: v as StudioSettings['curtainDirection'] })
          }
        />
        <SliderControl
          label="CURTAIN DENSITY"
          value={settings.curtainDensity}
          min={0}
          max={100}
          onChange={(v) => onUpdateSettings({ curtainDensity: v })}
        />
        <SliderControl
          label="EXTRUSION LENGTH"
          value={settings.curtainLength}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ curtainLength: v })}
        />
        <SliderControl
          label="CURTAIN OPACITY"
          value={settings.curtainOpacity}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ curtainOpacity: v })}
        />

        <ToggleRow
          label="PORTRAIT WINDOW"
          checked={settings.portraitWindow}
          onChange={(v) => onUpdateSettings({ portraitWindow: v })}
        />
        <SelectControl
          label="WINDOW TREATMENT"
          value={settings.windowTreatment}
          options={[
            { value: 'halftone', label: 'HALFTONE' },
            { value: 'engrave', label: 'ENGRAVE' },
            { value: 'source', label: 'SOURCE' },
          ]}
          onChange={(v) =>
            onUpdateSettings({ windowTreatment: v as StudioSettings['windowTreatment'] })
          }
        />
        <SliderControl
          label="WINDOW WIDTH"
          value={settings.windowWidth}
          min={10}
          max={70}
          unit="%"
          onChange={(v) => onUpdateSettings({ windowWidth: v })}
        />
        <SliderControl
          label="BACKDROP BLUR"
          value={settings.windowBlur}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ windowBlur: v })}
        />
        <SliderControl
          label="DOT / LINE DETAIL"
          value={settings.windowTexture}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ windowTexture: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="08B / DITHER PRINT"
        meta={settings.ditherPrint ? settings.ditherPalette.toUpperCase() : 'OFF'}
        metaActive={settings.ditherPrint}
        open={open.dither}
        onToggle={() => toggle('dither')}
      >
        <ToggleRow
          label="DITHER PRINT"
          checked={settings.ditherPrint}
          onChange={(v) => onUpdateSettings({ ditherPrint: v })}
        />
        <SelectControl
          label="DITHER ALGORITHM"
          value={settings.ditherAlgorithm}
          options={[
            { value: 'atkinson', label: 'ATKINSON / ORGANIC DOT' },
            { value: 'floyd-steinberg', label: 'FLOYD–STEINBERG / DENSE' },
            { value: 'bayer', label: 'BAYER 4×4 / ORDERED' },
            { value: 'blue-noise', label: 'BLUE NOISE / STOCHASTIC' },
          ]}
          onChange={(v) =>
            onUpdateSettings({ ditherAlgorithm: v as StudioSettings['ditherAlgorithm'] })
          }
        />
        <SliderControl
          label="GRAIN PITCH @1080"
          value={settings.ditherCellSize}
          min={1}
          max={32}
          step={0.5}
          decimals={1}
          unit="px"
          onChange={(v) => onUpdateSettings({ ditherCellSize: v })}
        />
        <SliderControl
          label="DITHER THRESHOLD"
          value={settings.ditherThreshold}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ ditherThreshold: v })}
        />
        <SliderControl
          label="DITHER CONTRAST"
          value={settings.ditherContrast}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ ditherContrast: v })}
        />
        <SliderControl
          label="EDGE PRESERVE"
          value={settings.ditherEdgePreserve}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ ditherEdgePreserve: v })}
        />

        <div className="field-group">
          <span className="field-label">INK / PAPER PALETTE</span>
          <div className="palette-grid">
            {Object.values(DITHER_PALETTES).map((pal) => (
              <button
                key={pal.key}
                type="button"
                className={`palette-card ${settings.ditherPalette === pal.key ? 'is-active' : ''}`}
                onClick={() => onUpdateSettings({ ditherPalette: pal.key as DitherPaletteKey })}
              >
                <div className="palette-swatches">
                  <span style={{ background: pal.ink }} />
                  <span style={{ background: pal.paper }} />
                </div>
                <span className="palette-name">{pal.name}</span>
              </button>
            ))}
          </div>
        </div>

        <ToggleRow
          label="INVERT PRINT"
          checked={settings.ditherInvert}
          onChange={(v) => onUpdateSettings({ ditherInvert: v })}
        />
        <SliderControl
          label="DITHER OPACITY"
          value={settings.ditherOpacity}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ ditherOpacity: v })}
        />
        <SelectControl
          label="DITHER BLEND"
          value={settings.ditherBlend}
          options={BLEND_MODES}
          onChange={(v) => onUpdateSettings({ ditherBlend: v as BlendMode })}
        />
        <SliderControl
          label="DITHER MOTION"
          value={settings.ditherMotion}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ ditherMotion: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="08C / PIXEL MEMORY"
        meta={settings.pixelMemory ? settings.pixelMemoryStyle.toUpperCase() : 'OFF'}
        metaActive={settings.pixelMemory}
        open={open.memory}
        onToggle={() => toggle('memory')}
      >
        <ToggleRow
          label="PIXEL MEMORY"
          checked={settings.pixelMemory}
          onChange={(v) => onUpdateSettings({ pixelMemory: v })}
        />
        <SelectControl
          label="MEMORY PROGRAM"
          value={settings.pixelMemoryStyle}
          options={[
            { value: 'archive', label: 'ARCHIVE FIELD / BINARY CELLS' },
            { value: 'echo', label: 'HORIZONTAL ECHO / SOURCE COLOR' },
            { value: 'glyph', label: 'GLYPH CLOUD / TYPE DENSITY' },
          ]}
          onChange={(v) =>
            onUpdateSettings({ pixelMemoryStyle: v as StudioSettings['pixelMemoryStyle'] })
          }
        />
        <SliderControl
          label="CELL PITCH @1080"
          value={settings.pixelMemoryCellSize}
          min={3}
          max={48}
          step={0.5}
          decimals={1}
          unit="px"
          onChange={(v) => onUpdateSettings({ pixelMemoryCellSize: v })}
        />
        <SliderControl
          label="BINARY CUT"
          value={settings.pixelMemoryThreshold}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ pixelMemoryThreshold: v })}
        />
        <SliderControl
          label="HORIZONTAL FEEDBACK"
          value={settings.pixelMemoryFeedback}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ pixelMemoryFeedback: v })}
        />
        <SliderControl
          label="MEMORY WINDOWS"
          value={settings.pixelMemoryWindows}
          min={0}
          max={10}
          onChange={(v) => onUpdateSettings({ pixelMemoryWindows: v })}
        />
        <SliderControl
          label="ENTROPY MOTION"
          value={settings.pixelMemoryEntropy}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ pixelMemoryEntropy: v })}
        />
        <SliderControl
          label="MEMORY OPACITY"
          value={settings.pixelMemoryOpacity}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ pixelMemoryOpacity: v })}
        />

        <div className="field-group">
          <span className="field-label">INK / PAPER / ACCENT</span>
          <div className="palette-grid">
            {Object.values(PIXEL_MEMORY_PALETTES).map((pal) => (
              <button
                key={pal.key}
                type="button"
                className={`palette-card ${settings.pixelMemoryPalette === pal.key ? 'is-active' : ''}`}
                onClick={() =>
                  onUpdateSettings({ pixelMemoryPalette: pal.key as PixelMemoryPaletteKey })
                }
              >
                <div className="palette-swatches">
                  <span style={{ background: pal.ink }} />
                  <span style={{ background: pal.paper }} />
                  <span style={{ background: pal.accent }} />
                </div>
                <span className="palette-name">{pal.name}</span>
              </button>
            ))}
          </div>
        </div>
      </AccordionSection>

      <AccordionSection
        title="09 / GEOMETRY CHAIN"
        meta={settings.chain ? `${settings.chainCount}` : 'OFF'}
        metaActive={settings.chain}
        open={open.chain}
        onToggle={() => toggle('chain')}
      >
        <ToggleRow
          label="CIRCLE CHAIN"
          checked={settings.chain}
          onChange={(v) => onUpdateSettings({ chain: v })}
        />
        <ToggleRow
          label="CHAIN INTERSECTIONS"
          checked={settings.chainIntersections}
          onChange={(v) => onUpdateSettings({ chainIntersections: v })}
        />
        <SliderControl
          label="CHAIN COUNT"
          value={settings.chainCount}
          min={3}
          max={15}
          onChange={(v) => onUpdateSettings({ chainCount: v })}
        />
        <SliderControl
          label="CHAIN ANGLE"
          value={settings.chainAngle}
          min={0}
          max={180}
          unit="°"
          onChange={(v) => onUpdateSettings({ chainAngle: v })}
        />
        <SliderControl
          label="BASE RADIUS"
          value={settings.chainRadius}
          min={36}
          max={320}
          unit="px"
          onChange={(v) => onUpdateSettings({ chainRadius: v })}
        />
        <SliderControl
          label="SIZE RATIO"
          value={settings.chainRatio}
          min={0.55}
          max={1.08}
          step={0.01}
          decimals={2}
          unit="×"
          onChange={(v) => onUpdateSettings({ chainRatio: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="10 / COLOR + BLEND"
        meta={look.colorMode.toUpperCase()}
        open={open.color}
        onToggle={() => toggle('color')}
      >
        <div className="palette-grid">
          {Object.values(MAIN_PALETTES).map((pal) => (
            <button
              key={pal.key}
              type="button"
              className={`palette-card ${look.paletteKey === pal.key ? 'is-active' : ''}`}
              onClick={() => onUpdateLook({ paletteKey: pal.key as PaletteKey })}
            >
              <div className="palette-swatches">
                <span style={{ background: pal.bg }} />
                <span style={{ background: pal.primary }} />
                <span style={{ background: pal.accent }} />
              </div>
              <span className="palette-name">{pal.name}</span>
            </button>
          ))}
        </div>

        <div className="field-group">
          <span className="field-label">SOURCE COLOR</span>
          <div className="tab-switch-3">
            {(['source', 'hybrid', 'duotone'] as ColorMode[]).map((cm) => (
              <button
                key={cm}
                type="button"
                className={look.colorMode === cm ? 'is-active' : ''}
                onClick={() => onUpdateLook({ colorMode: cm })}
              >
                {cm === 'source' ? 'ORIGINAL' : cm.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <SelectControl
          label="GEOMETRY BLEND"
          value={look.blendMode}
          options={BLEND_MODES}
          onChange={(v) => onUpdateLook({ blendMode: v as BlendMode })}
        />
      </AccordionSection>

      <AccordionSection
        title="11 / AUDIO REACTIVE"
        meta={look.audio.reactive ? 'SYNC' : 'OFF'}
        metaActive={look.audio.reactive}
        open={open.audio}
        onToggle={() => toggle('audio')}
      >
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUploadAudio(f);
          }}
        />
        <button
          type="button"
          className="action-split-btn"
          onClick={() => audioInputRef.current?.click()}
        >
          <span>{audioName ? audioName.slice(0, 18) : 'LOAD AUDIO TRACK'}</span>
          <span className="sub">MP3 · WAV · M4A</span>
        </button>

        {audioName && (
          <button type="button" className="action-split-btn" onClick={onToggleAudioPlay}>
            <span>{audioPlaying ? 'PAUSE TRACK' : 'PLAY TRACK'}</span>
            <span className="sub">{audioPlaying ? '● LIVE' : '▶'}</span>
          </button>
        )}

        <ToggleRow
          label="RHYTHM SYNC"
          checked={look.audio.reactive}
          onChange={(v) => onUpdateAudio({ reactive: v })}
        />
        <ToggleRow
          label="INCLUDE IN MP4"
          checked={look.audio.includeInMp4}
          onChange={(v) => onUpdateAudio({ includeInMp4: v })}
        />
        <SliderControl
          label="BPM"
          value={look.audio.bpm}
          min={65}
          max={180}
          onChange={(v) => onUpdateAudio({ bpm: v })}
        />
        <SliderControl
          label="BEAT OFFSET"
          value={look.audio.beatOffset}
          min={-1000}
          max={1000}
          step={10}
          unit="ms"
          onChange={(v) => onUpdateAudio({ beatOffset: v })}
        />
        <SliderControl
          label="SYNC STRENGTH"
          value={look.audio.syncStrength}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateAudio({ syncStrength: v })}
        />
        <SliderControl
          label="BASS → SCALE"
          value={look.audio.bassGain}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateAudio({ bassGain: v })}
        />
        <SliderControl
          label="MID → LINKS"
          value={look.audio.midGain}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateAudio({ midGain: v })}
        />
        <SliderControl
          label="HIGH → DETAIL"
          value={look.audio.highGain}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateAudio({ highGain: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="12 / MOTION PROGRAM"
        meta={look.motion.toUpperCase()}
        metaActive={look.motion !== 'none'}
        open={open.motion}
        onToggle={() => toggle('motion')}
      >
        <SelectControl
          label="GEOMETRY MOTION"
          value={look.motion}
          options={[
            { value: 'none', label: 'MOTION OFF' },
            { value: 'drift', label: 'CONTOUR FLOW' },
            { value: 'pulse', label: 'SIGNAL PULSE' },
            { value: 'scan', label: 'SCAN SWEEP' },
            { value: 'parallax', label: 'PARALLAX' },
            { value: 'assemble', label: 'ASSEMBLE' },
            { value: 'orbit', label: 'ORBIT' },
            { value: 'wave', label: 'EDGE WAVE' },
            { value: 'glitch', label: 'GLITCH SLICE' },
            { value: 'auto', label: 'AUTO SEQUENCE' },
          ]}
          onChange={(v) => onUpdateLook({ motion: v as MotionMode })}
        />
        <ToggleRow
          label="FREEZE STILL FRAME"
          checked={look.freezeStillFrame}
          onChange={(v) => onUpdateLook({ freezeStillFrame: v })}
        />
        <SliderControl
          label="MOTION SPEED"
          value={settings.motionSpeed}
          min={0}
          max={100}
          onChange={(v) => onUpdateSettings({ motionSpeed: v })}
        />
        <SliderControl
          label="MOTION AMOUNT"
          value={look.motionAmount}
          min={0}
          max={100}
          onChange={(v) => onUpdateLook({ motionAmount: v })}
        />

        <button
          type="button"
          className="action-split-btn"
          onClick={() => onUpdateLook({ seed: Math.floor(Math.random() * 999) + 1 })}
        >
          <span>STRUCTURE SEED</span>
          <span className="sub">{String(look.seed).padStart(3, '0')} ↻</span>
        </button>
      </AccordionSection>

      <AccordionSection
        title="13 / OUTPUT"
        meta="LOCAL"
        open={open.output}
        onToggle={() => toggle('output')}
      >
        <SelectControl
          label="FORMAT"
          value={look.aspectKey}
          options={Object.entries(ASPECT_PRESETS).map(([k, v]) => ({
            value: k,
            label: v.label,
          }))}
          onChange={(v) => onUpdateLook({ aspectKey: v as AspectKey })}
        />
        <div className="field-group">
          <span className="field-label">SOURCE RATIO → AUTO / MANUAL OVERRIDE</span>
        </div>

        <SelectControl
          label="VIDEO LENGTH"
          value={String(look.recordDuration)}
          options={[
            { value: '3', label: '3 SECONDS' },
            { value: '5', label: '5 SECONDS' },
            { value: '8', label: '8 SECONDS' },
            { value: '10', label: '10 SECONDS' },
            { value: '12', label: '12 SECONDS' },
          ]}
          onChange={(v) =>
            onUpdateLook({ recordDuration: Number(v) as LookState['recordDuration'] })
          }
        />

        <button type="button" className="out-btn is-primary" onClick={onOpenShare}>
          <span>SHARE TO SOCIAL</span>
          <span>X / IG ↗</span>
        </button>
        <button type="button" className="out-btn" onClick={onExportPng}>
          <span>EXPORT STILL PNG</span>
          <span>↗</span>
        </button>
        <button type="button" className="out-btn" onClick={onExportVideo}>
          <div>
            <div>EXPORT INSTAGRAM REELS</div>
            <div className="out-sub">1080×1920 · 30FPS · 8Mbps</div>
          </div>
          <span>MP4 ●</span>
        </button>
        <button type="button" className="out-btn" onClick={onExportVideo}>
          <div>
            <div>EXPORT X POST</div>
            <div className="out-sub">720×1280 · 30FPS · 5Mbps</div>
          </div>
          <span>MP4 ●</span>
        </button>

        <div className="maker-card">
          <div className="maker-row">
            <div className="maker-avatar">T</div>
            <div>
              <div className="maker-name">TARUN</div>
              <div className="maker-handle">@tarun</div>
            </div>
          </div>
          <a
            className="maker-follow"
            href={`${import.meta.env.BASE_URL}case-study`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('case-study');
            }}
          >
            CASE STUDY &amp; STUDIO NOTES ↗
          </a>
        </div>

        <div className="panel-footer-links">
          <a
            href={`${import.meta.env.BASE_URL}manual`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('manual');
            }}
          >
            PRO manual ↗
          </a>
          <a
            href={`${import.meta.env.BASE_URL}privacy`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('privacy');
            }}
          >
            Privacy
          </a>
        </div>
      </AccordionSection>
    </aside>
  );
};
