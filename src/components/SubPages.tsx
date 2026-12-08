import React from 'react';
import { RoutePage, StudioMode } from '../types/studio';

interface SubPageProps {
  onNavigate: (page: RoutePage, mode?: StudioMode) => void;
}

const MANUAL_SECTIONS = [
  ['start', '01 / START & SOURCES', 'Drop any still image (JPG, PNG, WEBP) or video (MP4, MOV, WEBM) directly into 01 / SOURCE. All processing runs locally inside your browser via Web Worker and HTML5 Canvas.'],
  ['presets', '02 / LOOK PRESETS & ROLL', 'Choose from 21 curated drafting presets in PRO mode, or switch to EASY mode and tap ROLL to generate fresh deterministic worlds from a single source.'],
  ['contour-studio', '03 / CONTOUR STUDIO', 'Extracts multi-level topographic isolines using Marching Squares or flowing tangent engraving streamlines driven by image luminance gradients.'],
  ['field-extraction', '04 / FIELD EXTRACTION', 'Samples salient edge points from the Sobel gradient magnitude field. Adjust NODE DENSITY and EDGE THRESHOLD to balance signal clarity.'],
  ['shape-system', '05 / SHAPE SYSTEM', 'Maps geometric primitives (CIRCLE, SQUARE, DIAMOND, CROSS, BRACKET, MIXED) onto feature nodes using hierarchy and deterministic seed variation.'],
  ['connections', '06 / CONNECTIONS', 'Connects extracted nodes via PROXIMITY, 2D DELAUNAY triangulation, EDGE CHAIN, RADIAL hubs, ORTHOGONAL circuit routing, or HYBRID graphs.'],
  ['surface', '07 / SURFACE & OPACITY', 'Blends CRT scanline fields, stochastic film grain, source opacity, and geometric overlay opacity.'],
  ['subjects', '08 / SUBJECTS & PERSON FIT', 'Detects focal subject bounds and facial topology regions to protect faces, isolate silhouettes, or project triangulated face meshes and pose rigs.'],
  ['signal-layers', '09 / SIGNAL LAYERS', 'Master toggle matrix for all 11 geometric and pixel-transform layers.'],
  ['grid-system', '10 / GRID SYSTEM', 'Overlays architectural drafting grids: MEASURE, EDITORIAL negative-space blocks, FRAGMENT broken modules, and DATA signal indices.'],
  ['source-transforms', '11 / SPECTRAL CURTAIN & PORTRAIT WINDOW', 'Extrudes vertical luminance streaks (SPECTRAL CURTAIN) or isolates a focused halftone/engraved editorial band over a blurred backdrop (PORTRAIT WINDOW).'],
  ['dither-print', '12 / DITHER PRINT', 'Applies Atkinson, Floyd–Steinberg, Bayer 4×4, or Blue Noise dithering mapped to 2-color risograph Ink/Paper palettes.'],
  ['pixel-memory', '13 / PIXEL MEMORY', 'Renders binary archive cells, horizontal echo feedback slices, or ASCII glyph density clouds with glitched memory windows.'],
  ['geometry-chain', '14 / GEOMETRY CHAIN', 'Projects recursive golden-ratio circle chains and highlights geometric circle-circle intersection points.'],
  ['color-blend', '15 / COLOR + BLEND', 'Switch between ORIGINAL, HYBRID, and DUOTONE source grading across 4 studio palettes and 13 canvas composite blend modes.'],
  ['audio-reactive', '16 / AUDIO REACTIVE', 'Load MP3/WAV/M4A tracks to drive scale, links, and contour detail via real-time FFT Bass/Mid/High bands or BPM rhythm sync.'],
  ['motion-program', '17 / MOTION PROGRAM & EXPORT', 'Animate compositions with 10 motion programs and export full-resolution PNG stills or recorded motion video clips.'],
];

export const ManualPage: React.FC<SubPageProps> = ({ onNavigate }) => (
  <div className="page-container">
    <div className="manual-layout">
      <nav className="manual-toc">
        <h3>CONTENTS</h3>
        {MANUAL_SECTIONS.map(([id, title]) => (
          <a key={id} href={`#${id}`}>
            {title}
          </a>
        ))}
      </nav>

      <div>
        <div className="editorial-header">
          <div className="field-label">DASH / REFERENCE</div>
          <h1>The PRO manual.</h1>
          <div className="field-label">UPDATED 2026.09.14 · ON-DEVICE STUDIO GUIDE</div>
          <div style={{ marginTop: 18 }}>
            <button
              type="button"
              className="hdr-btn hdr-btn-primary"
              onClick={() => onNavigate('studio', 'pro')}
            >
              OPEN PRO STUDIO →
            </button>
          </div>
        </div>

        {MANUAL_SECTIONS.map(([id, title, body]) => (
          <section key={id} id={id} className="manual-card">
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
      </div>
    </div>
  </div>
);

export const PrivacyPage: React.FC<SubPageProps> = ({ onNavigate }) => (
  <div className="page-container">
    <div className="editorial-header">
      <div className="field-label">DASH / PRIVACY</div>
      <h1>Privacy &amp; On-Device Processing</h1>
      <p style={{ color: 'var(--muted)', maxWidth: 680 }}>
        DASH is engineered so your creative sources never leave your device.
      </p>
      <div style={{ marginTop: 18 }}>
        <button
          type="button"
          className="hdr-btn hdr-btn-primary"
          onClick={() => onNavigate('studio', 'pro')}
        >
          RETURN TO STUDIO →
        </button>
      </div>
    </div>

    <div className="modal-body-2col" style={{ padding: 0 }}>
      <div className="manual-card">
        <h2>01 / UPLOADED SOURCE FILES</h2>
        <p>
          Images, videos, and audio tracks dropped into the studio are read via local Object URLs and HTML5 Canvas in your browser memory. Nothing is uploaded to a remote server.
        </p>
      </div>
      <div className="manual-card">
        <h2>02 / CUSTOM PRESETS</h2>
        <p>
          Saved presets in LOOKS are stored locally in your browser via <code>localStorage</code> under <code>dash.custom-presets.v1</code> (up to 50 presets) and can be exported as JSON.
        </p>
      </div>
      <div className="manual-card">
        <h2>03 / REAL-TIME RENDERING</h2>
        <p>
          Contour marching squares, Sobel gradient extraction, Delaunay triangulation, dithering, and pixel memory run 100% client-side.
        </p>
      </div>
      <div className="manual-card">
        <h2>04 / EXPORTED MEDIA</h2>
        <p>
          PNG stills and motion video recordings are encoded directly in-browser and saved straight to your downloads folder.
        </p>
      </div>
    </div>
  </div>
);

export const CaseStudyPage: React.FC<SubPageProps> = ({ onNavigate }) => (
  <div className="page-container">
    <div className="editorial-header">
      <div className="field-label">TARUN / STUDIO CASE STUDY</div>
      <h1>Turning photos and video into moving geometry.</h1>
      <p style={{ color: 'var(--muted)', maxWidth: 680, fontSize: 15 }}>
        Built as a tactile technical drafting studio for artists, designers, and motion creators who want immediate generative control over photography and film.
      </p>
      <div style={{ marginTop: 18, display: 'flex', gap: 10 }}>
        <button
          type="button"
          className="hdr-btn hdr-btn-primary"
          onClick={() => onNavigate('studio', 'pro')}
        >
          LAUNCH PRO STUDIO →
        </button>
        <button type="button" className="hdr-btn" onClick={() => onNavigate('studio', 'easy')}>
          TRY EASY MODE
        </button>
      </div>
    </div>

    <div className="kpi-banner">
      <div className="kpi-cell is-coral">
        <div className="kpi-num">1.41M</div>
        <div className="kpi-label">SOCIAL VIDEO PLAYS</div>
      </div>
      <div className="kpi-cell">
        <div className="kpi-num">150K</div>
        <div className="kpi-label">STUDIO PAGE VIEWS</div>
      </div>
      <div className="kpi-cell">
        <div className="kpi-num">82K</div>
        <div className="kpi-label">CREATOR VISITS</div>
      </div>
    </div>

    <div className="modal-body-2col" style={{ padding: 0 }}>
      <div className="manual-card">
        <h2>ARCHITECTURAL DRAFTING UI</h2>
        <p>
          Inspired by technical plotters, oscilloscope telemetry, and Swiss typographic grids—combining sharp 0px borders, monospace tabular metrics, and high-contrast ink/paper aesthetics.
        </p>
      </div>
      <div className="manual-card">
        <h2>DUAL WORKFLOW: EASY &amp; PRO</h2>
        <p>
          EASY mode lets anyone roll deterministic visual worlds in one tap, while PRO mode exposes 13 modular signal layers, Web Worker contour analysis, dithering, and audio-reactive sync.
        </p>
      </div>
    </div>
  </div>
);
