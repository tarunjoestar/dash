import React, { useState } from 'react';
import { COPY } from '../data/i18n';
import { ConnectionMode, LookState, PrimitiveType, StudioSettings } from '../types/studio';
import { AccordionSection, SelectControl, SliderControl, ToggleRow } from './StudioControls';

interface LeftPanelProps {
  look: LookState;
  onUpdateLook: (patch: Partial<LookState>) => void;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onPickFile: () => void;
  onDropFile: (file: File) => void;
  onNextSample: () => void;
}

const PRIMITIVES: { id: PrimitiveType; icon: string; label: string }[] = [
  { id: 'circle', icon: '○', label: 'CIRCLE' },
  { id: 'square', icon: '□', label: 'SQUARE' },
  { id: 'diamond', icon: '◇', label: 'DIAMOND' },
  { id: 'cross', icon: '＋', label: 'CROSS' },
  { id: 'bracket', icon: '⌜⌟', label: 'BRACKET' },
  { id: 'mixed', icon: '○□', label: 'MIXED' },
];

export const LeftPanel: React.FC<LeftPanelProps> = ({
  look,
  onUpdateLook,
  onUpdateSettings,
  onPickFile,
  onDropFile,
  onNextSample,
}) => {
  const { settings } = look;
  const [open, setOpen] = useState<Record<string, boolean>>({
    source: true,
    contour: true,
    field: false,
    shape: false,
    connections: false,
    surface: false,
  });
  const [dragOver, setDragOver] = useState(false);

  const toggle = (k: string) => setOpen((s) => ({ ...s, [k]: !s[k] }));

  return (
    <aside className="left-panel">
      <AccordionSection
        title="01 / SOURCE"
        meta="IMAGE"
        metaActive
        open={open.source}
        onToggle={() => toggle('source')}
      >
        <div
          className={`dropzone ${dragOver ? 'is-drag' : ''}`}
          onClick={onPickFile}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) onDropFile(f);
          }}
        >
          <span className="dropzone-icon">⚡</span>
          <span className="dropzone-title">{COPY.dropTitle}</span>
          <span className="dropzone-sub">{COPY.dropSub}</span>
          <span className="dropzone-note">{COPY.dropNote}</span>
        </div>

        <button type="button" className="action-split-btn" onClick={onNextSample}>
          <span>{COPY.newPhoto}</span>
          <span className="sub">{COPY.fromUnsplash}</span>
        </button>

        <details className="details-toggle">
          <summary>▸ {COPY.aboutAnalysis}</summary>
          <p>{COPY.aboutAnalysisBody}</p>
        </details>
      </AccordionSection>

      <AccordionSection
        title="CONTOUR STUDIO"
        meta={settings.contourField ? 'EDIT' : 'OFF'}
        metaActive={settings.contourField}
        open={open.contour}
        onToggle={() => toggle('contour')}
      >
        <ToggleRow
          label="SOURCE CONTOURS"
          hint="Contours of light and flowing engraved lines"
          checked={settings.contourField}
          onChange={(v) => onUpdateSettings({ contourField: v })}
        />

        <SelectControl
          label="DRAWING METHOD"
          value={settings.contourStyle}
          options={[
            { value: 'topographic', label: 'TOPOGRAPHIC / Contours of light' },
            { value: 'engraving', label: 'FLOW ENGRAVING / Streamlines' },
          ]}
          onChange={(v) =>
            onUpdateSettings({ contourStyle: v as StudioSettings['contourStyle'] })
          }
        />

        <SliderControl
          label="CONTOUR LEVELS"
          value={settings.contourLevels}
          min={4}
          max={32}
          onChange={(v) => onUpdateSettings({ contourLevels: v })}
        />
        <SliderControl
          label="LINE DETAIL"
          value={settings.contourDetail}
          min={0}
          max={100}
          onChange={(v) => onUpdateSettings({ contourDetail: v })}
        />
        <SliderControl
          label="CONTOUR OPACITY"
          value={settings.contourOpacity}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ contourOpacity: v })}
        />
        <SliderControl
          label="FLOW SPEED"
          value={settings.contourDrift}
          min={0}
          max={100}
          onChange={(v) => onUpdateSettings({ contourDrift: v })}
        />

        <ToggleRow
          label="ARTWORK FRAME"
          checked={settings.artworkFrame}
          onChange={(v) => onUpdateSettings({ artworkFrame: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="02 / FIELD EXTRACTION"
        meta={`${settings.density}`}
        open={open.field}
        onToggle={() => toggle('field')}
      >
        <SliderControl
          label="NODE DENSITY"
          value={settings.density}
          min={0}
          max={100}
          onChange={(v) => onUpdateSettings({ density: v })}
        />
        <SliderControl
          label="EDGE THRESHOLD"
          value={settings.threshold}
          min={0}
          max={100}
          onChange={(v) => onUpdateSettings({ threshold: v })}
        />
        <SliderControl
          label="POINT RADIUS"
          value={settings.pointRadius}
          min={0.4}
          max={4}
          step={0.05}
          decimals={2}
          unit="px"
          onChange={(v) => onUpdateSettings({ pointRadius: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="03 / SHAPE SYSTEM"
        meta={look.primitive.toUpperCase()}
        open={open.shape}
        onToggle={() => toggle('shape')}
      >
        <div className="primitive-grid">
          {PRIMITIVES.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`primitive-btn ${look.primitive === p.id ? 'is-active' : ''}`}
              onClick={() => onUpdateLook({ primitive: p.id })}
            >
              <span>{p.icon}</span>
              <span>{p.label}</span>
            </button>
          ))}
        </div>

        <SliderControl
          label="MIN SHAPE"
          value={settings.shapeMin}
          min={2}
          max={28}
          unit="px"
          onChange={(v) => onUpdateSettings({ shapeMin: v })}
        />
        <SliderControl
          label="MAX SHAPE"
          value={settings.shapeMax}
          min={10}
          max={90}
          unit="px"
          onChange={(v) => onUpdateSettings({ shapeMax: v })}
        />
        <SliderControl
          label="FEATURE SIZE"
          value={settings.featureSizing}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ featureSizing: v })}
        />
        <SliderControl
          label="SEED VARIATION"
          value={settings.sizeVariation}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ sizeVariation: v })}
        />
        <SliderControl
          label="SIZE HIERARCHY"
          value={settings.sizeHierarchy}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ sizeHierarchy: v })}
        />
        <SliderControl
          label="SHAPE STROKE"
          value={settings.shapeStroke}
          min={0.25}
          max={3}
          step={0.05}
          decimals={2}
          unit="px"
          onChange={(v) => onUpdateSettings({ shapeStroke: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="04 / CONNECTIONS"
        meta={look.connectionMode.toUpperCase()}
        open={open.connections}
        onToggle={() => toggle('connections')}
      >
        <SelectControl
          label="EDGE LINK SYSTEM"
          value={look.connectionMode}
          options={[
            { value: 'proximity', label: 'PROXIMITY' },
            { value: 'triangulate', label: 'DELAUNAY' },
            { value: 'contour', label: 'EDGE CHAIN' },
            { value: 'radial', label: 'RADIAL' },
            { value: 'orthogonal', label: 'ORTHOGONAL' },
            { value: 'hybrid', label: 'HYBRID' },
          ]}
          onChange={(v) => onUpdateLook({ connectionMode: v as ConnectionMode })}
        />
        <SliderControl
          label="MAX DISTANCE"
          value={settings.connection}
          min={18}
          max={160}
          unit="px"
          onChange={(v) => onUpdateSettings({ connection: v })}
        />
        <SliderControl
          label="LINE CONFIDENCE"
          value={settings.edgeConfidence}
          min={0}
          max={70}
          unit="%"
          onChange={(v) => onUpdateSettings({ edgeConfidence: v })}
        />
        <SliderControl
          label="LINE WEIGHT"
          value={settings.lineWeight}
          min={0.2}
          max={2.5}
          step={0.05}
          decimals={2}
          unit="px"
          onChange={(v) => onUpdateSettings({ lineWeight: v })}
        />
      </AccordionSection>

      <AccordionSection
        title="05 / SURFACE"
        meta={`${settings.baseOpacity}%`}
        open={open.surface}
        onToggle={() => toggle('surface')}
      >
        <SliderControl
          label="SCANLINE FIELD"
          value={settings.scanlines}
          min={0}
          max={100}
          onChange={(v) => onUpdateSettings({ scanlines: v })}
        />
        <SliderControl
          label="GRAIN"
          value={settings.grain}
          min={0}
          max={100}
          onChange={(v) => onUpdateSettings({ grain: v })}
        />
        <SliderControl
          label="SOURCE OPACITY"
          value={settings.baseOpacity}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ baseOpacity: v })}
        />
        <SliderControl
          label="OVERLAY OPACITY"
          value={settings.overlayOpacity}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onUpdateSettings({ overlayOpacity: v })}
        />
      </AccordionSection>
    </aside>
  );
};
