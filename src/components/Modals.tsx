import React, { useEffect, useState } from 'react';
import { COPY } from '../data/i18n';
import { ASPECT_PRESETS } from '../data/palettes';
import { CustomPresetRecord, LookDocument, LookState } from '../types/studio';

interface LookLibraryModalProps {
  open: boolean;
  look: LookState;
  customPresets: CustomPresetRecord[];
  onClose: () => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
  onApplyPresetDoc: (doc: LookDocument) => void;
}

export function buildLookDocument(look: LookState, name: string): LookDocument {
  return {
    format: 'dash.look',
    version: 1,
    name: name.trim() || 'PORTRAIT TRACE 01',
    look: {
      settings: look.settings,
      paletteKey: look.paletteKey,
      primitive: look.primitive,
      connectionMode: look.connectionMode,
      motion: look.motion,
      colorMode: look.colorMode,
      blendMode: look.blendMode,
      personMode: look.personMode,
      faceGuard: look.faceGuard,
      seed: look.seed,
      motionAmount: look.motionAmount,
      personStrength: look.personStrength,
      faceGuardSize: look.faceGuardSize,
      faceGuardFeather: look.faceGuardFeather,
      audio: look.audio,
    },
  };
}

export const LookLibraryModal: React.FC<LookLibraryModalProps> = ({
  open,
  look,
  customPresets,
  onClose,
  onSavePreset,
  onDeletePreset,
  onApplyPresetDoc,
}) => {
  const [name, setName] = useState('PORTRAIT TRACE 01');
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  const handleCopyJson = async () => {
    const json = JSON.stringify(buildLookDocument(look, name), null, 2);
    try {
      await navigator.clipboard.writeText(json);
      setFeedback('COPIED DASH.LOOK JSON TO CLIPBOARD');
    } catch {
      setImportText(json);
      setFeedback('CLIPBOARD BLOCKED — JSON DISPLAYED BELOW');
    }
  };

  const handleImport = () => {
    try {
      const parsed = JSON.parse(importText) as LookDocument;
      if (parsed.format !== 'dash.look' || parsed.version !== 1 || !parsed.look?.settings) {
        setFeedback('INVALID DASH.LOOK DOCUMENT');
        return;
      }
      onApplyPresetDoc(parsed);
      setFeedback(`APPLIED "${parsed.name}"`);
    } catch {
      setFeedback('JSON PARSE ERROR');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        id="look-library-dialog"
        className="look-library-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Looks and Preset Archive"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <div className="modal-eyebrow">DASH / LOOK LIBRARY</div>
            <h2>LOOKS &amp; PRESET ARCHIVE</h2>
          </div>
          <button type="button" className="hdr-btn" onClick={onClose}>
            CLOSE ×
          </button>
        </div>

        <div className="modal-body-2col">
          <div className="modal-card">
            <div className="field-label">01 / CURRENT LOOK</div>
            <input
              type="text"
              className="studio-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="PRESET NAME"
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className="out-btn is-primary"
                onClick={() => {
                  onSavePreset(name);
                  setFeedback(`SAVED "${name}" LOCALLY`);
                }}
              >
                <span>SAVE PRESET LOCAL</span>
                <span>＋</span>
              </button>
              <button type="button" className="out-btn" onClick={handleCopyJson}>
                <span>COPY SETTINGS JSON</span>
                <span>↗</span>
              </button>
            </div>

            <div className="field-label" style={{ marginTop: 10 }}>
              02 / IMPORT PASTE JSON
            </div>
            <textarea
              className="studio-textarea"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='Paste a "dash.look" v1 JSON document here...'
            />
            <button type="button" className="out-btn" onClick={handleImport}>
              <span>APPLY IMPORTED LOOK →</span>
              <span>V1</span>
            </button>
            {feedback && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--warn-fg)' }}>
                {feedback}
              </div>
            )}
          </div>

          <div className="modal-card">
            <div className="field-label">
              03 / MY PRESETS ({String(customPresets.length).padStart(2, '0')} / 50)
            </div>
            {customPresets.length === 0 ? (
              <p style={{ color: 'var(--muted-soft)', margin: 0 }}>
                No custom presets saved yet. Name the current look on the left and click SAVE PRESET LOCAL to archive it in browser storage.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {customPresets.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      border: '1px solid var(--line)',
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                        {item.name}
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--muted-soft)' }}>
                        {item.document.look.paletteKey.toUpperCase()} · {item.document.look.connectionMode.toUpperCase()}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="hdr-btn"
                        onClick={() => onApplyPresetDoc(item.document)}
                      >
                        LOAD
                      </button>
                      <button
                        type="button"
                        className="hdr-btn"
                        onClick={() => onDeletePreset(item.id)}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface ExportShareModalProps {
  open: boolean;
  look: LookState;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  recordingProgress: number | null;
  onClose: () => void;
  onExportPng: () => void;
  onExportVideo: () => void;
}

export const ExportShareModal: React.FC<ExportShareModalProps> = ({
  open,
  look,
  canvasRef,
  recordingProgress,
  onClose,
  onExportPng,
  onExportVideo,
}) => {
  const [dest, setDest] = useState<'x' | 'ig-feed' | 'ig-story' | 'ig-reel'>('ig-reel');
  const [media, setMedia] = useState<'still' | 'motion'>('still');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open && canvasRef.current) {
      setPreviewUrl(canvasRef.current.toDataURL('image/png'));
    }
  }, [open, canvasRef]);

  if (!open) return null;

  const aspect = ASPECT_PRESETS[look.aspectKey];
  const caption = `Created with DASH — Image + Motion Art Studio (${look.presetId.toUpperCase()} · SEED ${look.seed}) #MadeWithDASHApp`;

  const handleCopyImage = async () => {
    if (!canvasRef.current) return;
    try {
      const blob = await new Promise<Blob | null>((res) =>
        canvasRef.current?.toBlob(res, 'image/png'),
      );
      if (blob && navigator.clipboard && 'ClipboardItem' in window) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      onExportPng();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="share-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Save and share artwork"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <div className="modal-eyebrow">{COPY.exportEyebrow}</div>
            <h2>{COPY.exportTitle}</h2>
          </div>
          <button
            type="button"
            className="hdr-btn"
            style={{ color: 'var(--ink)', borderColor: 'rgba(16,18,20,0.35)' }}
            onClick={onClose}
          >
            {COPY.close} ×
          </button>
        </div>

        <div className="modal-body-2col">
          <div className="modal-card">
            <div className="field-label">01 / DESTINATION</div>
            <div className="palette-grid">
              {[
                ['x', 'X POST'],
                ['ig-feed', 'IG FEED'],
                ['ig-story', 'IG STORY'],
                ['ig-reel', 'IG REEL'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`palette-card ${dest === id ? 'is-active' : ''}`}
                  onClick={() => setDest(id as typeof dest)}
                >
                  <span className="palette-name">{label}</span>
                </button>
              ))}
            </div>

            <div className="field-label" style={{ marginTop: 6 }}>
              02 / MEDIA
            </div>
            <div className="palette-grid">
              <button
                type="button"
                className={`palette-card ${media === 'still' ? 'is-active' : ''}`}
                onClick={() => setMedia('still')}
              >
                <span className="palette-name">STILL PNG</span>
              </button>
              <button
                type="button"
                className={`palette-card ${media === 'motion' ? 'is-active' : ''}`}
                onClick={() => setMedia('motion')}
              >
                <span className="palette-name">MOTION VIDEO ({look.recordDuration}S)</span>
              </button>
            </div>

            <div
              style={{
                border: '1px solid var(--line)',
                padding: '10px 12px',
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                color: 'var(--muted)',
              }}
            >
              PLATFORM OPTIMIZED · {aspect.displayWidth} × {aspect.displayHeight} · ON-DEVICE RENDER
            </div>

            <div className="field-label">CAPTION &amp; TAG</div>
            <textarea className="studio-textarea" style={{ minHeight: 72 }} readOnly value={caption} />
          </div>

          <div className="modal-card" style={{ alignItems: 'center' }}>
            {previewUrl && (
              <div
                style={{
                  border: '1px solid var(--line-strong)',
                  padding: 8,
                  background: 'var(--ink)',
                  maxWidth: 260,
                }}
              >
                <img
                  src={previewUrl}
                  alt="Artwork preview"
                  style={{ display: 'block', width: '100%', height: 'auto' }}
                />
              </div>
            )}

            <button type="button" className="out-btn is-primary" onClick={onExportPng}>
              <span>{COPY.saveStillPng}</span>
              <span>PNG</span>
            </button>
            <button type="button" className="out-btn" onClick={handleCopyImage}>
              <span>{copied ? 'COPIED TO CLIPBOARD ✓' : COPY.copyImage}</span>
              <span>⎘</span>
            </button>
            <button
              type="button"
              className="out-btn"
              disabled={recordingProgress !== null}
              onClick={onExportVideo}
            >
              <span>
                {recordingProgress !== null
                  ? `RECORDING ${Math.round(recordingProgress * 100)}%...`
                  : COPY.exportReelsMp4}
              </span>
              <span>{look.recordDuration}S</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
