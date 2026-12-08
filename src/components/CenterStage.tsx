import React from 'react';
import { COPY } from '../data/i18n';
import { ASPECT_PRESETS } from '../data/palettes';
import { PRESETS } from '../data/presets';
import { AspectKey, LookState, StudioMode } from '../types/studio';

interface CenterStageProps {
  mode: StudioMode;
  look: LookState;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  frameCount: number;
  statusMessage: string;
  compareSource: boolean;
  edgeMap: boolean;
  isHeld: boolean;
  canUndo: boolean;
  canRedo: boolean;
  customCount: number;
  rollCount: number;
  showOnboarding: boolean;
  scanSweepKey: number;
  onSelectPreset: (id: string) => void;
  onOpenLooks: () => void;
  onFieldRandom: () => void;
  onRandomizeAll: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleCompare: () => void;
  onToggleEdgeMap: () => void;
  onToggleHold: () => void;
  onPickFile: () => void;
  onNextSample: () => void;
  onRoll: () => void;
  onDismissOnboarding: () => void;
  onChangeAspect: (a: AspectKey) => void;
  onExportPng: () => void;
  onOpenShare: () => void;
}

export const CenterStage: React.FC<CenterStageProps> = ({
  mode,
  look,
  canvasRef,
  frameCount,
  statusMessage,
  compareSource,
  edgeMap,
  isHeld,
  canUndo,
  canRedo,
  customCount,
  rollCount,
  showOnboarding,
  scanSweepKey,
  onSelectPreset,
  onOpenLooks,
  onFieldRandom,
  onRandomizeAll,
  onUndo,
  onRedo,
  onToggleCompare,
  onToggleEdgeMap,
  onToggleHold,
  onPickFile,
  onNextSample,
  onRoll,
  onDismissOnboarding,
  onChangeAspect,
  onExportPng,
  onOpenShare,
}) => {
  const aspect = ASPECT_PRESETS[look.aspectKey];
  const colorSummary = `${look.colorMode === 'source' ? 'SOURCE' : look.colorMode.toUpperCase()} / ${look.blendMode.toUpperCase()}`;

  const canvasViewport = (
    <div className={`canvas-bay ${mode === 'easy' ? 'is-easy' : ''}`}>
      <span className="axis-y">Y / LUMINANCE</span>
      <span className="axis-x">X / FRAME INDEX</span>

      {mode === 'easy' && rollCount > 0 && (
        <div className="easy-edition-readout">
          LOOK {String(rollCount).padStart(3, '0')} / STRUCTURE {String(look.seed).padStart(3, '0')}
        </div>
      )}

      {mode === 'easy' && (
        <div className="easy-series-badge">
          <div className="eyebrow">OPEN SERIES</div>
          <div className="title">ONE SOURCE / 100 WORLDS</div>
          <div className="sub">
            WORLD {String(Math.max(1, rollCount)).padStart(3, '0')} · #MadeWithDASHApp
          </div>
        </div>
      )}

      <div className="canvas-frame">
        <span className="canvas-corner tl">A–01</span>
        <span className="canvas-corner tr">
          {aspect.displayWidth} × {aspect.displayHeight}
        </span>
        <canvas ref={canvasRef} width={aspect.width} height={aspect.height} />
        {scanSweepKey > 0 && <div key={scanSweepKey} className="scan-sweep-overlay" />}
      </div>

      {mode === 'easy' && (
        <div className="easy-dock-wrap">
          {showOnboarding && (
            <div className="easy-onboarding">
              <div className="easy-onboarding-head">
                <span>{COPY.onboardingLabel}</span>
                <button
                  type="button"
                  style={{ border: 0, background: 'transparent', fontWeight: 700 }}
                  onClick={onDismissOnboarding}
                  aria-label="Close onboarding"
                >
                  ×
                </button>
              </div>
              <h4>{COPY.onboardingTitle}</h4>
              <p>{COPY.onboardingDesc}</p>
            </div>
          )}

          <div className="easy-stage-actions">
            <button type="button" className="dock-btn" onClick={onPickFile}>
              <span className="main">{COPY.easyUseMyPhoto}</span>
              <span className="sub">{COPY.easyUseMyPhotoSub}</span>
            </button>

            <button type="button" className="dock-btn" onClick={onNextSample}>
              <span className="main">{COPY.easyNewPhoto}</span>
              <span className="sub">{COPY.easyNewPhotoSub}</span>
            </button>

            <button type="button" className="roll-control" onClick={onRoll}>
              <span className="eyebrow">
                {rollCount === 0 ? COPY.easyStartHere : COPY.easyWorldAwaits(rollCount + 1)}
              </span>
              <span className="title">{rollCount === 0 ? COPY.easyRoll : COPY.easyRollAgain}</span>
              <span className="sub">{COPY.easyNext(rollCount + 1)}</span>
            </button>

            <div className="dock-btn" style={{ padding: '6px 10px' }}>
              <span className="sub">{COPY.easyFormat}</span>
              <select
                className="studio-select"
                style={{ border: 0, background: 'transparent', padding: '2px 16px 2px 4px', textAlign: 'center' }}
                value={look.aspectKey}
                onChange={(e) => onChangeAspect(e.target.value as AspectKey)}
              >
                {Object.entries(ASPECT_PRESETS).map(([k, v]) => (
                  <option key={k} value={k} style={{ background: '#16191c' }}>
                    {v.short}
                  </option>
                ))}
              </select>
            </div>

            <button type="button" className="dock-btn" onClick={onExportPng}>
              <span className="main">{COPY.easySavePng}</span>
              <span className="sub">{COPY.easySavePngSub}</span>
            </button>

            <button
              type="button"
              className={`dock-btn ${rollCount > 0 ? 'is-highlighted' : ''}`}
              onClick={onOpenShare}
            >
              <span className="main">{COPY.easySaveShare}</span>
              <span className="sub">{COPY.easySaveShareSub}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const statusBar = (
    <div className="stage-status">
      <div className="status-left">
        <span className="pulse-dot" />
        <span>{statusMessage}</span>
      </div>
      <div className="status-frame">FRAME {String(frameCount).padStart(4, '0')}</div>
      <div>{colorSummary}</div>
    </div>
  );

  if (mode === 'easy') {
    return (
      <main className="easy-shell">
        {canvasViewport}
        {statusBar}
      </main>
    );
  }

  return (
    <main className="stage-panel">
      <div className="stage-toolbar">
        <div className="toolbar-top">
          <div className="preset-picker">
            <span className="field-label">{COPY.lookPreset}</span>
            <select
              className="studio-select"
              value={look.presetId}
              onChange={(e) => onSelectPreset(e.target.value)}
            >
              <option value="custom">{COPY.customManual}</option>
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <button type="button" className="hdr-btn" onClick={onOpenLooks}>
            {COPY.looks} {String(customCount).padStart(2, '0')}
          </button>
        </div>

        <div className="toolbar-actions">
          <button type="button" className="tool-btn" onClick={onFieldRandom}>
            {COPY.fieldRandom}
          </button>
          <button type="button" className="tool-btn is-primary" onClick={onRandomizeAll}>
            {COPY.randomizeAll}
          </button>
          <button type="button" className="tool-btn" disabled={!canUndo} onClick={onUndo}>
            {COPY.undo}
          </button>
          <button type="button" className="tool-btn" disabled={!canRedo} onClick={onRedo}>
            {COPY.redo}
          </button>
          <button
            type="button"
            className={`tool-btn ${compareSource ? 'is-toggled' : ''}`}
            onClick={onToggleCompare}
          >
            {COPY.compareSource}
          </button>
          <button
            type="button"
            className={`tool-btn ${edgeMap ? 'is-toggled' : ''}`}
            onClick={onToggleEdgeMap}
          >
            {COPY.edgeMap}
          </button>
          <button
            type="button"
            className={`tool-btn ml-auto ${isHeld ? 'is-toggled' : ''}`}
            onClick={onToggleHold}
          >
            {isHeld ? COPY.resume : COPY.hold}
          </button>
        </div>
      </div>

      {canvasViewport}
      {statusBar}
    </main>
  );
};
