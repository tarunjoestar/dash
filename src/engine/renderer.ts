import {
  DITHER_PALETTES,
  MAIN_PALETTES,
  PIXEL_MEMORY_PALETTES,
} from '../data/palettes';
import { AudioConfig, LookState } from '../types/studio';
import { AnalysisResult, delaunayEdges, FeatureNode } from './analyzer';

export interface AudioLevels {
  bass: number; // 0..1
  mid: number; // 0..1
  high: number; // 0..1
  beat: number; // 0..1
}

export interface RenderOptions {
  look: LookState;
  source: HTMLCanvasElement | HTMLImageElement | HTMLVideoElement;
  analysis: AnalysisResult | null;
  timeSec: number;
  compareSource: boolean;
  edgeMap: boolean;
  audioLevels: AudioLevels;
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function drawCoverSource(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement | HTMLImageElement | HTMLVideoElement,
  w: number,
  h: number,
  offsetX = 0,
  offsetY = 0,
) {
  const sw =
    source instanceof HTMLVideoElement
      ? source.videoWidth || w
      : source instanceof HTMLImageElement
        ? source.naturalWidth || source.width || w
        : source.width;
  const sh =
    source instanceof HTMLVideoElement
      ? source.videoHeight || h
      : source instanceof HTMLImageElement
        ? source.naturalHeight || source.height || h
        : source.height;

  if (!sw || !sh) return;
  const scale = Math.max(w / sw, h / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = (w - dw) * 0.5 + offsetX;
  const dy = (h - dh) * 0.5 + offsetY;
  ctx.drawImage(source, dx, dy, dw, dh);
}

// Reusable scratch canvases to keep 60fps memory flat
let scratchBase: HTMLCanvasElement | null = null;
let scratchEffect: HTMLCanvasElement | null = null;
let scratchSmall: HTMLCanvasElement | null = null;

function ensureScratch(w: number, h: number) {
  if (!scratchBase) scratchBase = document.createElement('canvas');
  if (!scratchEffect) scratchEffect = document.createElement('canvas');
  if (!scratchSmall) scratchSmall = document.createElement('canvas');
  if (scratchBase.width !== w || scratchBase.height !== h) {
    scratchBase.width = w;
    scratchBase.height = h;
  }
  if (scratchEffect.width !== w || scratchEffect.height !== h) {
    scratchEffect.width = w;
    scratchEffect.height = h;
  }
  return { scratchBase, scratchEffect, scratchSmall };
}

export function renderStudioFrame(ctx: CanvasRenderingContext2D, opts: RenderOptions) {
  const { look, source, analysis, timeSec, compareSource, edgeMap, audioLevels } = opts;
  const { settings } = look;
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const palette = MAIN_PALETTES[look.paletteKey];

  const t = look.freezeStillFrame ? 0 : timeSec * (0.25 + (settings.motionSpeed / 100) * 1.6);
  const motionAmt = look.freezeStillFrame ? 0 : look.motionAmount / 100;

  // Audio reactive boosts
  const aSync = look.audio.reactive ? look.audio.syncStrength / 100 : 0;
  const bassBoost = aSync * audioLevels.bass * (look.audio.bassGain / 100);
  const midBoost = aSync * audioLevels.mid * (look.audio.midGain / 100);
  const highBoost = aSync * audioLevels.high * (look.audio.highGain / 100);

  // Motion transforms
  const effectiveMotion =
    look.motion === 'auto'
      ? (['drift', 'pulse', 'scan', 'wave', 'orbit'][Math.floor(timeSec * 0.35) % 5] as LookState['motion'])
      : look.motion;

  const parallaxX =
    effectiveMotion === 'parallax' ? Math.sin(t * 1.4) * 14 * motionAmt : 0;
  const parallaxY =
    effectiveMotion === 'parallax' ? Math.cos(t * 1.1) * 10 * motionAmt : 0;

  ctx.save();
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);

  // 1. Direct Compare Source mode
  if (compareSource) {
    drawCoverSource(ctx, source, w, h);
    ctx.restore();
    return;
  }

  // 2. Edge Map Debug View
  if (edgeMap && analysis) {
    renderEdgeMap(ctx, analysis, w, h, palette.primary, palette.accent);
    ctx.restore();
    return;
  }

  const { scratchBase: baseCanvas, scratchEffect: effectCanvas } = ensureScratch(w, h);
  const bCtx = baseCanvas.getContext('2d')!;
  bCtx.clearRect(0, 0, w, h);
  drawCoverSource(bCtx, source, w, h, parallaxX, parallaxY);

  // Apply base source color mode (original / hybrid / duotone)
  if (look.colorMode !== 'source') {
    applyColorTreatment(bCtx, w, h, look.colorMode, palette.bg, palette.primary, palette.accent);
  }

  // Draw base image onto main canvas with baseOpacity
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, settings.baseOpacity / 100));
  ctx.drawImage(baseCanvas, 0, 0);
  ctx.restore();

  // 3. Portrait Window (08 / Source Transforms)
  if (settings.portraitWindow) {
    renderPortraitWindow(ctx, baseCanvas, w, h, look, palette.primary);
  }

  // 4. Spectral Curtain (08 / Source Transforms)
  if (settings.spectralCurtain) {
    renderSpectralCurtain(ctx, baseCanvas, w, h, look, t);
  }

  // 5. Dither Print (08B)
  if (settings.ditherPrint) {
    renderDitherPrint(ctx, baseCanvas, effectCanvas, w, h, look, t);
  }

  // 6. Pixel Memory (08C)
  if (settings.pixelMemory) {
    renderPixelMemory(ctx, baseCanvas, w, h, look, t);
  }

  // 7. Subjects / Object Isolation & Annotations
  if (settings.objectFocus !== 'off' && analysis) {
    renderSubjectEffects(ctx, baseCanvas, analysis, w, h, look, palette.primary, palette.accent);
  }

  // 8. Geometric Signal Overlays (Contours, Grid, Connections, Nodes, Motifs, Chain)
  ctx.save();
  ctx.globalCompositeOperation = look.blendMode;
  ctx.globalAlpha = Math.max(0, Math.min(1, settings.overlayOpacity / 100));

  // 8A. Grid System (07B)
  if (settings.grid) {
    renderGridSystem(ctx, w, h, look, palette.primary, palette.accent, t);
  }

  // 8B. Contour Studio
  if (settings.contourField && analysis) {
    renderContours(ctx, analysis, w, h, look, palette, t, highBoost);
  }

  // 8C. Person Fit / Face Mesh / Pose Rig
  if (look.personMode !== 'off' && analysis) {
    renderPersonFit(ctx, analysis, w, h, look, palette);
  }

  // 8D. Edge Link Graph + Geometry Nodes + Labels
  if (analysis) {
    const filteredNodes = filterNodesForSubjects(analysis.nodes, look);
    const animatedNodes = animateNodes(filteredNodes, effectiveMotion, t, motionAmt, bassBoost, w, h);

    if (settings.network) {
      renderConnections(ctx, animatedNodes, w, h, look, palette, midBoost);
    }

    if (settings.nodeShapes) {
      renderNodes(ctx, animatedNodes, w, h, look, palette, bassBoost);
    }

    if (settings.circles) {
      renderAnchorMotifs(ctx, animatedNodes, w, h, palette, t, motionAmt, bassBoost);
    }

    if (settings.labels) {
      renderNodeLabels(ctx, animatedNodes, w, h, palette);
    }
  }

  // 8E. Circle Chain (09)
  if (settings.chain) {
    renderCircleChain(ctx, w, h, look, palette, t, motionAmt, bassBoost);
  }

  ctx.restore();

  // 9. Scanlines & Glitch Slice & Grain (05 / Surface)
  if (effectiveMotion === 'glitch' && motionAmt > 0) {
    renderGlitchSlices(ctx, w, h, t, motionAmt, look.seed);
  }

  if (effectiveMotion === 'scan' && motionAmt > 0) {
    const scanY = ((t * 0.25) % 1) * h;
    const g = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 40);
    g.addColorStop(0, 'transparent');
    g.addColorStop(0.5, `${palette.accent}55`);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, scanY - 40, w, 80);
  }

  if (settings.scanlines > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${(settings.scanlines / 100) * 0.42})`;
    for (let y = 0; y < h; y += 3) {
      ctx.fillRect(0, y, w, 1);
    }
    ctx.restore();
  }

  if (settings.grain > 0) {
    renderFilmGrain(ctx, w, h, settings.grain, Math.floor(timeSec * 12) + look.seed);
  }

  // 10. Artwork Frame (Contour Studio)
  if (settings.artworkFrame) {
    renderArtworkFrame(ctx, w, h, palette.primary);
  }

  ctx.restore();
}

function renderEdgeMap(
  ctx: CanvasRenderingContext2D,
  analysis: AnalysisResult,
  w: number,
  h: number,
  primary: string,
  accent: string,
) {
  ctx.fillStyle = '#07090b';
  ctx.fillRect(0, 0, w, h);
  const { width: aw, height: ah, grad } = analysis;
  const cw = w / aw;
  const ch = h / ah;

  for (let y = 0; y < ah; y++) {
    for (let x = 0; x < aw; x++) {
      const g = grad[y * aw + x];
      if (g < 0.08) continue;
      ctx.fillStyle = g > 0.45 ? accent : primary;
      ctx.globalAlpha = Math.min(1, g * 1.4);
      ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
    }
  }
  ctx.globalAlpha = 1;
}

function applyColorTreatment(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: 'hybrid' | 'duotone',
  bgHex: string,
  priHex: string,
  accHex: string,
) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const [br, bg, bb] = hexToRgb(bgHex);
  const [pr, pg, pb] = hexToRgb(priHex);
  const [ar, ag, ab] = hexToRgb(accHex);
  const mixAmt = mode === 'duotone' ? 1 : 0.58;

  for (let i = 0; i < d.length; i += 4) {
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    let tr: number;
    let tg: number;
    let tb: number;
    if (lum < 0.55) {
      const k = lum / 0.55;
      tr = br + (pr - br) * k;
      tg = bg + (pg - bg) * k;
      tb = bb + (pb - bb) * k;
    } else {
      const k = (lum - 0.55) / 0.45;
      tr = pr + (ar - pr) * k;
      tg = pg + (ag - pg) * k;
      tb = pb + (ab - pb) * k;
    }
    d[i] = d[i] * (1 - mixAmt) + tr * mixAmt;
    d[i + 1] = d[i + 1] * (1 - mixAmt) + tg * mixAmt;
    d[i + 2] = d[i + 2] * (1 - mixAmt) + tb * mixAmt;
  }
  ctx.putImageData(img, 0, 0);
}

function renderPortraitWindow(
  ctx: CanvasRenderingContext2D,
  baseCanvas: HTMLCanvasElement,
  w: number,
  h: number,
  look: LookState,
  primary: string,
) {
  const { settings } = look;
  const winW = w * (settings.windowWidth / 100);
  const x0 = (w - winW) * 0.5;
  const y0 = h * 0.1;
  const winH = h * 0.8;

  // Blur backdrop
  if (settings.windowBlur > 0) {
    ctx.save();
    ctx.filter = `blur(${(settings.windowBlur / 100) * 18}px)`;
    ctx.drawImage(baseCanvas, 0, 0);
    ctx.restore();
    ctx.fillStyle = 'rgba(8, 10, 12, 0.28)';
    ctx.fillRect(0, 0, w, h);
  }

  // Focused window cutout
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, winW, winH);
  ctx.clip();
  ctx.drawImage(baseCanvas, 0, 0);

  if (settings.windowTreatment === 'halftone') {
    const bCtx = baseCanvas.getContext('2d')!;
    const pitch = Math.max(5, Math.round(14 - (settings.windowTexture / 100) * 8));
    const data = bCtx.getImageData(Math.floor(x0), Math.floor(y0), Math.ceil(winW), Math.ceil(winH));
    ctx.fillStyle = '#0c0e11';
    ctx.fillRect(x0, y0, winW, winH);
    ctx.fillStyle = '#f1f2ef';
    for (let yy = 0; yy < data.height; yy += pitch) {
      for (let xx = 0; xx < data.width; xx += pitch) {
        const idx = (yy * data.width + xx) * 4;
        const lum = (0.299 * data.data[idx] + 0.587 * data.data[idx + 1] + 0.114 * data.data[idx + 2]) / 255;
        const r = (pitch * 0.48) * lum;
        if (r > 0.4) {
          ctx.beginPath();
          ctx.arc(x0 + xx + pitch * 0.5, y0 + yy + pitch * 0.5, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (settings.windowTreatment === 'engrave') {
    ctx.strokeStyle = 'rgba(241, 242, 239, 0.28)';
    ctx.lineWidth = 1;
    const spacing = Math.max(3, Math.round(10 - (settings.windowTexture / 100) * 6));
    for (let y = y0; y < y0 + winH; y += spacing) {
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + winW, y);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Architectural window framing lines
  ctx.save();
  ctx.strokeStyle = primary;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, winW, winH);
  ctx.restore();
}

function renderSpectralCurtain(
  ctx: CanvasRenderingContext2D,
  baseCanvas: HTMLCanvasElement,
  w: number,
  h: number,
  look: LookState,
  t: number,
) {
  const { settings } = look;
  const cols = Math.max(24, Math.round(24 + (settings.curtainDensity / 100) * 140));
  const colW = w / cols;
  const extLen = h * (settings.curtainLength / 100) * 0.75;
  const dir = settings.curtainDirection;
  const bCtx = baseCanvas.getContext('2d')!;
  const img = bCtx.getImageData(0, 0, w, h).data;

  ctx.save();
  ctx.globalAlpha = settings.curtainOpacity / 100;

  for (let i = 0; i < cols; i++) {
    const x = Math.floor(i * colW + colW * 0.5);
    const waveOffset = Math.sin(t * 1.4 + i * 0.16) * 0.08;
    const sampleY = Math.floor(Math.max(0, Math.min(h - 1, h * (0.42 + waveOffset))));
    const idx = (sampleY * w + Math.min(w - 1, x)) * 4;
    const r = img[idx];
    const g = img[idx + 1];
    const b = img[idx + 2];
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const len = extLen * (0.25 + lum * 0.85);

    if (dir === 'down' || dir === 'both') {
      const grad = ctx.createLinearGradient(x, sampleY, x, Math.min(h, sampleY + len));
      grad.addColorStop(0, `rgba(${r},${g},${b},0.85)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(i * colW, sampleY, Math.max(1, colW - 0.6), len);
    }
    if (dir === 'up' || dir === 'both') {
      const grad = ctx.createLinearGradient(x, sampleY, x, Math.max(0, sampleY - len));
      grad.addColorStop(0, `rgba(${r},${g},${b},0.85)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(i * colW, sampleY - len, Math.max(1, colW - 0.6), len);
    }
  }
  ctx.restore();
}

function renderDitherPrint(
  ctx: CanvasRenderingContext2D,
  baseCanvas: HTMLCanvasElement,
  effectCanvas: HTMLCanvasElement,
  w: number,
  h: number,
  look: LookState,
  t: number,
) {
  const { settings } = look;
  const pal = DITHER_PALETTES[settings.ditherPalette];
  const [ir, ig, ib] = hexToRgb(settings.ditherInvert ? pal.paper : pal.ink);
  const [pr, pg, pb] = hexToRgb(settings.ditherInvert ? pal.ink : pal.paper);

  const cell = Math.max(1, Math.round(settings.ditherCellSize));
  const dw = Math.max(16, Math.floor(w / cell));
  const dh = Math.max(16, Math.floor(h / cell));

  const small = scratchSmall!;
  small.width = dw;
  small.height = dh;
  const sCtx = small.getContext('2d')!;
  sCtx.drawImage(baseCanvas, 0, 0, dw, dh);
  const img = sCtx.getImageData(0, 0, dw, dh);
  const data = img.data;

  const gray = new Float32Array(dw * dh);
  const contrast = 0.5 + (settings.ditherContrast / 100) * 1.8;
  const motionDrift =
    settings.ditherMotion > 0 ? Math.sin(t * 2) * (settings.ditherMotion / 100) * 0.14 : 0;
  const thresh = settings.ditherThreshold / 100 + motionDrift;

  for (let i = 0; i < dw * dh; i++) {
    const p = i * 4;
    let lum = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255;
    lum = (lum - 0.5) * contrast + 0.5;
    gray[i] = Math.max(0, Math.min(1, lum));
  }

  const edgeBoost = settings.ditherEdgePreserve / 100;
  if (edgeBoost > 0.05) {
    const orig = gray.slice();
    for (let y = 1; y < dh - 1; y++) {
      for (let x = 1; x < dw - 1; x++) {
        const idx = y * dw + x;
        const lap =
          4 * orig[idx] - orig[idx - 1] - orig[idx + 1] - orig[idx - dw] - orig[idx + dw];
        gray[idx] = Math.max(0, Math.min(1, orig[idx] + lap * edgeBoost * 0.55));
      }
    }
  }

  const algo = settings.ditherAlgorithm;
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const idx = y * dw + x;
      const oldVal = gray[idx];
      let bit = 0;

      if (algo === 'bayer') {
        const bayerVal = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
        bit = oldVal > bayerVal * (0.4 + thresh * 1.2) ? 1 : 0;
      } else if (algo === 'blue-noise') {
        const n = hash2(x, y, look.seed);
        bit = oldVal > n * (0.4 + thresh * 1.2) ? 1 : 0;
      } else {
        bit = oldVal >= thresh ? 1 : 0;
        const err = oldVal - bit;
        if (algo === 'floyd-steinberg') {
          if (x + 1 < dw) gray[idx + 1] += err * (7 / 16);
          if (y + 1 < dh) {
            if (x > 0) gray[idx + dw - 1] += err * (3 / 16);
            gray[idx + dw] += err * (5 / 16);
            if (x + 1 < dw) gray[idx + dw + 1] += err * (1 / 16);
          }
        } else {
          // Atkinson
          const e8 = err / 8;
          if (x + 1 < dw) gray[idx + 1] += e8;
          if (x + 2 < dw) gray[idx + 2] += e8;
          if (y + 1 < dh) {
            if (x > 0) gray[idx + dw - 1] += e8;
            gray[idx + dw] += e8;
            if (x + 1 < dw) gray[idx + dw + 1] += e8;
          }
          if (y + 2 < dh) gray[idx + dw * 2] += e8;
        }
      }

      const p = idx * 4;
      if (bit === 1) {
        data[p] = pr;
        data[p + 1] = pg;
        data[p + 2] = pb;
      } else {
        data[p] = ir;
        data[p + 1] = ig;
        data[p + 2] = ib;
      }
      data[p + 3] = 255;
    }
  }

  sCtx.putImageData(img, 0, 0);
  const eCtx = effectCanvas.getContext('2d')!;
  eCtx.clearRect(0, 0, w, h);
  eCtx.imageSmoothingEnabled = false;
  eCtx.drawImage(small, 0, 0, w, h);

  ctx.save();
  ctx.globalAlpha = settings.ditherOpacity / 100;
  ctx.globalCompositeOperation = settings.ditherBlend;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(effectCanvas, 0, 0);
  ctx.restore();
}

function renderPixelMemory(
  ctx: CanvasRenderingContext2D,
  baseCanvas: HTMLCanvasElement,
  w: number,
  h: number,
  look: LookState,
  t: number,
) {
  const { settings } = look;
  const pal = PIXEL_MEMORY_PALETTES[settings.pixelMemoryPalette];
  const cell = Math.max(4, Math.round(settings.pixelMemoryCellSize));
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const bCtx = baseCanvas.getContext('2d')!;
  const img = bCtx.getImageData(0, 0, w, h).data;
  const thresh = settings.pixelMemoryThreshold / 100;
  const entropy = settings.pixelMemoryEntropy / 100;
  const glyphs = ' .:-=+*#%@01';

  ctx.save();
  ctx.globalAlpha = settings.pixelMemoryOpacity / 100;

  if (settings.pixelMemoryStyle === 'archive' || settings.pixelMemoryStyle === 'glyph') {
    ctx.fillStyle = pal.paper;
    ctx.fillRect(0, 0, w, h);
    if (settings.pixelMemoryStyle === 'glyph') {
      ctx.font = `${Math.max(7, cell)}px "Geist Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
    }

    for (let r = 0; r < rows; r++) {
      const rowNoise = hash2(r, Math.floor(t * 4), look.seed);
      const shift =
        rowNoise < entropy * 0.25 ? Math.round((rowNoise - 0.12) * 8) : 0;
      for (let c = 0; c < cols; c++) {
        const sx = Math.min(w - 1, Math.max(0, (c + shift) * cell + Math.floor(cell * 0.5)));
        const sy = Math.min(h - 1, r * cell + Math.floor(cell * 0.5));
        const idx = (sy * w + sx) * 4;
        const lum = (0.299 * img[idx] + 0.587 * img[idx + 1] + 0.114 * img[idx + 2]) / 255;

        if (settings.pixelMemoryStyle === 'archive') {
          if (lum < thresh) {
            ctx.fillStyle = lum < thresh * 0.35 ? pal.ink : hash2(c, r, look.seed) < 0.08 ? pal.accent : pal.ink;
            ctx.fillRect(c * cell, r * cell, cell - 0.8, cell - 0.8);
          }
        } else {
          const gi = Math.min(glyphs.length - 1, Math.floor((1 - lum) * glyphs.length));
          const ch = glyphs[gi];
          if (ch !== ' ') {
            ctx.fillStyle = gi > glyphs.length - 3 ? pal.accent : pal.ink;
            ctx.fillText(ch, c * cell + cell * 0.5, r * cell + cell * 0.5);
          }
        }
      }
    }
  } else {
    // Horizontal Echo / Source Color
    const fb = settings.pixelMemoryFeedback / 100;
    for (let r = 0; r < rows; r++) {
      const y = r * cell;
      const n = hash2(r, Math.floor(t * 6), look.seed + 91);
      if (n < fb * 0.65) {
        const shift = (n - 0.3) * w * 0.18 * (0.4 + entropy);
        ctx.drawImage(baseCanvas, 0, y, w, cell, shift, y, w, cell);
      }
    }
  }

  // Memory Windows (displaced rectangular memory blocks)
  const winCount = settings.pixelMemoryWindows;
  for (let i = 0; i < winCount; i++) {
    const rx = hash2(i, 1, look.seed + Math.floor(t * 2));
    const ry = hash2(i, 2, look.seed + Math.floor(t * 2));
    const rw = w * (0.14 + hash2(i, 3, look.seed) * 0.28);
    const rh = h * (0.04 + hash2(i, 4, look.seed) * 0.12);
    const sx = rx * (w - rw);
    const sy = ry * (h - rh);
    const dx = Math.max(0, Math.min(w - rw, sx + (hash2(i, 5, look.seed) - 0.5) * 90));
    ctx.drawImage(baseCanvas, sx, sy, rw, rh, dx, sy, rw, rh);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(dx, sy, rw, rh);
  }

  ctx.restore();
}

function renderSubjectEffects(
  ctx: CanvasRenderingContext2D,
  baseCanvas: HTMLCanvasElement,
  analysis: AnalysisResult,
  w: number,
  h: number,
  look: LookState,
  primary: string,
  accent: string,
) {
  const { subject } = analysis;
  const bx = subject.x * w;
  const by = subject.y * h;
  const bw = subject.w * w;
  const bh = subject.h * h;

  if (look.settings.objectFocus === 'only') {
    ctx.save();
    ctx.fillStyle = '#07090b';
    ctx.fillRect(0, 0, w, h);
    ctx.beginPath();
    ctx.rect(bx, by, bw, bh);
    ctx.clip();
    ctx.drawImage(baseCanvas, 0, 0);
    ctx.restore();
  } else if (look.settings.objectFocus === 'emphasize') {
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.restore();
  }

  if (look.settings.objectLabels) {
    ctx.save();
    const corner = 18;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    // Top-left bracket
    ctx.beginPath();
    ctx.moveTo(bx, by + corner);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx + corner, by);
    // Top-right bracket
    ctx.moveTo(bx + bw - corner, by);
    ctx.lineTo(bx + bw, by);
    ctx.lineTo(bx + bw, by + corner);
    // Bottom-left
    ctx.moveTo(bx, by + bh - corner);
    ctx.lineTo(bx, by + bh);
    ctx.lineTo(bx + corner, by + bh);
    // Bottom-right
    ctx.moveTo(bx + bw - corner, by + bh);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(bx + bw, by + bh - corner);
    ctx.stroke();

    ctx.fillStyle = 'rgba(10, 12, 14, 0.84)';
    ctx.fillRect(bx, Math.max(4, by - 18), 148, 16);
    ctx.fillStyle = primary;
    ctx.font = '10px "Geist Mono", monospace';
    ctx.fillText(`SUBJECT ${(subject.confidence * 100).toFixed(0)}%`, bx + 6, Math.max(15, by - 6));
    ctx.restore();
  }
}

function renderGridSystem(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  look: LookState,
  primary: string,
  accent: string,
  t: number,
) {
  const { settings } = look;
  const cols = Math.max(4, Math.min(28, settings.gridModules));
  const rows = Math.round(cols * (h / w));
  const cw = w / cols;
  const ch = h / rows;

  ctx.save();
  ctx.globalAlpha = settings.gridOpacity / 100;
  ctx.strokeStyle = primary;
  ctx.lineWidth = 0.75;

  if (settings.gridProgram === 'measure') {
    for (let c = 1; c < cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cw, 0);
      ctx.lineTo(c * cw, h);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * ch);
      ctx.lineTo(w, r * ch);
      ctx.stroke();
    }
  } else {
    const varAmt = settings.gridVariation / 100;
    const neg = settings.gridNegativeSpace / 100;
    const gap = settings.gridGap;
    const motionShift = settings.gridMotion > 0 ? Math.floor(t * 2) : 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const n = hash2(c + motionShift, r, look.seed);
        if (n < neg * 0.75) continue;
        const x = c * cw + gap * 0.5;
        const y = r * ch + gap * 0.5;
        const bw = cw - gap + (n - 0.5) * cw * varAmt * 0.5;
        const bh = ch - gap;

        if (settings.gridProgram === 'fragment' && n > 0.68) {
          ctx.fillStyle = `${primary}28`;
          ctx.fillRect(x, y, bw, bh);
        }
        ctx.strokeRect(x, y, Math.max(4, bw), Math.max(4, bh));

        if (settings.gridProgram === 'data' && n > 0.72) {
          ctx.fillStyle = accent;
          ctx.font = '8px "Geist Mono", monospace';
          ctx.fillText(`${c}.${r}`, x + 4, y + 11);
        }
      }
    }
  }
  ctx.restore();
}

function renderContours(
  ctx: CanvasRenderingContext2D,
  analysis: AnalysisResult,
  w: number,
  h: number,
  look: LookState,
  palette: { bg: string; primary: string; accent: string },
  t: number,
  highBoost: number,
) {
  const { settings } = look;
  const alpha = Math.max(0, Math.min(1, (settings.contourOpacity / 100) + highBoost * 0.2));
  const drift = (settings.contourDrift / 100) * (look.freezeStillFrame ? 0 : 1);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = settings.contourStyle === 'engraving' ? 0.95 : 1.05;

  if (settings.contourStyle === 'engraving') {
    // Flow-field gradient tangent streamlines
    const { width: aw, height: ah, gx, gy, grad } = analysis;
    const stride = settings.contourDetail > 65 ? 4 : 6;
    ctx.strokeStyle = palette.primary;
    for (let y = 4; y < ah - 4; y += stride) {
      for (let x = 4; x < aw - 4; x += stride) {
        const idx = y * aw + x;
        if (grad[idx] < 0.08) continue;
        let px = (x / aw) * w;
        let py = (y / ah) * h;
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let step = 0; step < 6; step++) {
          const ax = Math.max(0, Math.min(aw - 1, Math.floor((px / w) * aw)));
          const ay = Math.max(0, Math.min(ah - 1, Math.floor((py / h) * ah)));
          const i2 = ay * aw + ax;
          // Tangent perpendicular to gradient
          const tx = -gy[i2];
          const ty = gx[i2];
          const mag = Math.hypot(tx, ty) || 1;
          const phase = drift > 0 ? Math.sin(t * 2 + step * 0.4) * 2.5 * drift : 0;
          px += (tx / mag) * 8 + phase;
          py += (ty / mag) * 8;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
  } else {
    // Topographic iso-contours split into 3 color bands (paper, primary, accent)
    const buckets: Path2D[] = [new Path2D(), new Path2D(), new Path2D()];
    const colors = ['#f1f2ef', palette.primary, palette.accent];

    for (const seg of analysis.contours) {
      const b = seg.level > 0.72 ? 2 : seg.level > 0.4 ? 1 : 0;
      const wobble =
        drift > 0 ? Math.sin(t * 1.6 + seg.level * 12 + seg.y1 * 6) * 4 * drift : 0;
      buckets[b].moveTo(seg.x1 * w + wobble, seg.y1 * h);
      buckets[b].lineTo(seg.x2 * w + wobble, seg.y2 * h);
    }

    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = colors[i];
      ctx.globalAlpha = alpha * (i === 0 ? 0.55 : i === 1 ? 0.75 : 0.65);
      ctx.stroke(buckets[i]);
    }
  }

  ctx.restore();
}

function renderPersonFit(
  ctx: CanvasRenderingContext2D,
  analysis: AnalysisResult,
  w: number,
  h: number,
  look: LookState,
  palette: { primary: string; accent: string },
) {
  const { subject } = analysis;
  const fx = subject.faceX * w;
  const fy = subject.faceY * h;
  const frx = subject.faceRx * w * (look.faceGuardSize / 100);
  const fry = subject.faceRy * h * (look.faceGuardSize / 100);

  ctx.save();
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 1;

  if (look.personMode === 'silhouette' || look.personMode === 'full') {
    ctx.globalAlpha = (look.personStrength / 100) * 0.65;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(subject.x * w, subject.y * h, subject.w * w, subject.h * h);
    ctx.setLineDash([]);
  }

  if (look.personMode === 'pose' || look.personMode === 'full') {
    const cx = (subject.x + subject.w * 0.5) * w;
    const shoulderY = fy + fry * 1.45;
    const hipY = (subject.y + subject.h * 0.78) * h;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(cx, shoulderY);
    ctx.lineTo(cx, hipY);
    ctx.moveTo(cx - subject.w * w * 0.34, shoulderY + 12);
    ctx.lineTo(cx, shoulderY);
    ctx.lineTo(cx + subject.w * w * 0.34, shoulderY + 12);
    ctx.stroke();
  }

  if (look.personMode === 'face' || look.personMode === 'full' || look.settings.faceFieldDebug) {
    // Procedural geometric face mesh triangulation
    const pts: { x: number; y: number }[] = [];
    const rings = 3;
    pts.push({ x: fx, y: fy });
    for (let r = 1; r <= rings; r++) {
      const cnt = r * 6;
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2;
        pts.push({
          x: fx + Math.cos(a) * frx * (r / rings),
          y: fy + Math.sin(a) * fry * (r / rings),
        });
      }
    }
    const edges = delaunayEdges(pts, Math.max(frx, fry) * 0.9);
    ctx.strokeStyle = palette.primary;
    ctx.globalAlpha = look.settings.faceFieldDebug ? 0.65 : 0.35;
    ctx.beginPath();
    for (const [u, v] of edges) {
      ctx.moveTo(pts[u].x, pts[u].y);
      ctx.lineTo(pts[v].x, pts[v].y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function filterNodesForSubjects(nodes: FeatureNode[], look: LookState): FeatureNode[] {
  if (look.faceGuard === 'off' && look.settings.objectFocus === 'off') return nodes;
  return nodes.filter((n, idx) => {
    if (look.settings.objectFocus === 'only' && !n.inSubject) return false;
    if (look.settings.objectFocus === 'protect' && n.inSubject && idx % 3 !== 0) return false;
    if (look.faceGuard === 'exclude' && n.inFace) return false;
    if (look.faceGuard === 'reduce' && n.inFace && idx % 3 !== 0) return false;
    return true;
  });
}

function animateNodes(
  nodes: FeatureNode[],
  motion: LookState['motion'],
  t: number,
  amount: number,
  bassBoost: number,
  w: number,
  h: number,
) {
  return nodes.map((n, i) => {
    let x = n.x * w;
    let y = n.y * h;
    if (motion === 'drift') {
      x += Math.sin(t + i * 0.4) * 8 * amount;
      y += Math.cos(t * 0.8 + i * 0.3) * 8 * amount;
    } else if (motion === 'wave') {
      x += Math.sin(t * 1.8 + n.y * 10) * 14 * amount;
    } else if (motion === 'orbit') {
      const a = t * 0.8 + i * 0.25;
      x += Math.cos(a) * 10 * amount;
      y += Math.sin(a) * 10 * amount;
    } else if (motion === 'assemble') {
      const k = 1 - Math.abs(Math.sin(t * 0.4)) * 0.25 * amount;
      x = w * 0.5 + (x - w * 0.5) * k;
      y = h * 0.5 + (y - h * 0.5) * k;
    }
    const pulse =
      motion === 'pulse' ? 1 + Math.sin(t * 2.8 + i * 0.5) * 0.25 * amount : 1;
    return {
      ...n,
      px: x,
      py: y,
      scale: pulse * (1 + bassBoost * 0.6),
    };
  });
}

function renderConnections(
  ctx: CanvasRenderingContext2D,
  nodes: (FeatureNode & { px: number; py: number; scale: number })[],
  w: number,
  h: number,
  look: LookState,
  palette: { primary: string; accent: string },
  midBoost: number,
) {
  if (nodes.length < 2) return;
  const maxD = look.settings.connection * (w / 720) * (1 + midBoost * 0.4);
  const maxD2 = maxD * maxD;
  const confCut = look.settings.edgeConfidence / 100;

  ctx.save();
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = look.settings.lineWeight;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();

  if (look.connectionMode === 'triangulate' || look.connectionMode === 'hybrid') {
    const edges = delaunayEdges(
      nodes.map((n) => ({ x: n.px, y: n.py })),
      maxD * 1.45,
    );
    for (const [u, v] of edges) {
      if ((nodes[u].strength + nodes[v].strength) * 0.5 < confCut) continue;
      ctx.moveTo(nodes[u].px, nodes[u].py);
      ctx.lineTo(nodes[v].px, nodes[v].py);
    }
  } else if (look.connectionMode === 'radial') {
    const hub = nodes[0];
    for (let i = 1; i < Math.min(nodes.length, 38); i++) {
      ctx.moveTo(hub.px, hub.py);
      ctx.lineTo(nodes[i].px, nodes[i].py);
    }
  } else if (look.connectionMode === 'orthogonal') {
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      let best = -1;
      let bestD2 = maxD2;
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].px - a.px;
        const dy = nodes[j].py - a.py;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = j;
        }
      }
      if (best !== -1) {
        const b = nodes[best];
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, a.py);
        ctx.lineTo(b.px, b.py);
      }
    }
  } else {
    // proximity / contour
    for (let i = 0; i < nodes.length; i++) {
      let links = 0;
      for (let j = i + 1; j < nodes.length && links < 3; j++) {
        const dx = nodes[j].px - nodes[i].px;
        const dy = nodes[j].py - nodes[i].py;
        if (dx * dx + dy * dy <= maxD2) {
          ctx.moveTo(nodes[i].px, nodes[i].py);
          ctx.lineTo(nodes[j].px, nodes[j].py);
          links++;
        }
      }
    }
  }

  ctx.stroke();
  ctx.restore();
}

function renderNodes(
  ctx: CanvasRenderingContext2D,
  nodes: (FeatureNode & { px: number; py: number; scale: number })[],
  w: number,
  _h: number,
  look: LookState,
  palette: { primary: string; accent: string },
  _bassBoost: number,
) {
  const { settings } = look;
  const ptR = settings.pointRadius * (w / 720);
  const sMin = settings.shapeMin;
  const sMax = settings.shapeMax;
  const featW = settings.featureSizing / 100;
  const varW = settings.sizeVariation / 100;
  const hierW = settings.sizeHierarchy / 100;

  ctx.save();
  ctx.lineWidth = settings.shapeStroke;
  const shapes = ['circle', 'square', 'diamond', 'cross', 'bracket'] as const;

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const isAccent = i % 7 === 0;
    ctx.strokeStyle = isAccent ? palette.accent : palette.primary;
    ctx.fillStyle = '#f1f2ef';

    // Core point dot
    if (ptR > 0.2) {
      ctx.beginPath();
      ctx.arc(n.px, n.py, ptR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw outer primitive on stronger nodes
    if (i % 3 !== 0 && look.primitive !== 'bracket') continue;
    const rank = 1 - i / Math.max(1, nodes.length);
    const size =
      (sMin + (sMax - sMin) * (n.strength * featW + rank * hierW) * 0.5) *
      (1 + (hash2(i, 9, look.seed) - 0.5) * varW) *
      n.scale;
    const half = size * 0.5;
    const kind =
      look.primitive === 'mixed' ? shapes[i % shapes.length] : look.primitive;

    ctx.beginPath();
    if (kind === 'circle') {
      ctx.arc(n.px, n.py, half, 0, Math.PI * 2);
    } else if (kind === 'square') {
      ctx.rect(n.px - half, n.py - half, size, size);
    } else if (kind === 'diamond') {
      ctx.moveTo(n.px, n.py - half);
      ctx.lineTo(n.px + half, n.py);
      ctx.lineTo(n.px, n.py + half);
      ctx.lineTo(n.px - half, n.py);
      ctx.closePath();
    } else if (kind === 'cross') {
      ctx.moveTo(n.px - half, n.py);
      ctx.lineTo(n.px + half, n.py);
      ctx.moveTo(n.px, n.py - half);
      ctx.lineTo(n.px, n.py + half);
    } else {
      // bracket ⌜⌟
      const leg = Math.max(3, size * 0.35);
      ctx.moveTo(n.px - half, n.py - half + leg);
      ctx.lineTo(n.px - half, n.py - half);
      ctx.lineTo(n.px - half + leg, n.py - half);
      ctx.moveTo(n.px + half - leg, n.py + half);
      ctx.lineTo(n.px + half, n.py + half);
      ctx.lineTo(n.px + half, n.py + half - leg);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function renderAnchorMotifs(
  ctx: CanvasRenderingContext2D,
  nodes: (FeatureNode & { px: number; py: number })[],
  _w: number,
  _h: number,
  palette: { primary: string; accent: string },
  t: number,
  motionAmt: number,
  bassBoost: number,
) {
  ctx.save();
  const count = Math.min(4, nodes.length);
  for (let i = 0; i < count; i++) {
    const n = nodes[i * Math.max(1, Math.floor(nodes.length / count))];
    if (!n) continue;
    const r = (24 + i * 14) * (1 + Math.sin(t + i) * 0.12 * motionAmt + bassBoost * 0.4);
    ctx.strokeStyle = i === 0 ? palette.accent : palette.primary;
    ctx.lineWidth = 0.9;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(n.px, n.py, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(n.px, n.py, r * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function renderNodeLabels(
  ctx: CanvasRenderingContext2D,
  nodes: (FeatureNode & { px: number; py: number })[],
  w: number,
  h: number,
  palette: { primary: string; accent: string },
) {
  ctx.save();
  ctx.font = '9px "Geist Mono", monospace';
  ctx.fillStyle = palette.accent;
  const step = Math.max(1, Math.floor(nodes.length / 10));
  for (let i = 0; i < nodes.length && i < step * 10; i += step) {
    const n = nodes[i];
    const code = `N-${String(i + 1).padStart(2, '0')} · ${((n.px / w) * 100).toFixed(0)},${((n.py / h) * 100).toFixed(0)}`;
    ctx.fillText(code, n.px + 7, n.py - 5);
  }
  ctx.restore();
}

function renderCircleChain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  look: LookState,
  palette: { primary: string; accent: string },
  t: number,
  motionAmt: number,
  bassBoost: number,
) {
  const { settings } = look;
  const count = settings.chainCount;
  const angleRad = ((settings.chainAngle + t * 18 * motionAmt) * Math.PI) / 180;
  let r = settings.chainRadius * (w / 720) * (1 + bassBoost * 0.25);
  let cx = w * 0.5;
  let cy = h * 0.46;

  const circles: { x: number; y: number; r: number }[] = [];
  ctx.save();
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 0.9;
  ctx.globalAlpha = 0.75;

  for (let i = 0; i < count; i++) {
    circles.push({ x: cx, y: cy, r });
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const nextR = r * settings.chainRatio;
    const stepDist = r * 0.62;
    const a = angleRad + i * 0.35;
    cx += Math.cos(a) * stepDist;
    cy += Math.sin(a) * stepDist;
    r = nextR;
  }

  if (settings.chainIntersections) {
    ctx.fillStyle = palette.accent;
    for (let i = 0; i < circles.length - 1; i++) {
      const c1 = circles[i];
      const c2 = circles[i + 1];
      const d = Math.hypot(c2.x - c1.x, c2.y - c1.y);
      if (d > 0 && d < c1.r + c2.r && d > Math.abs(c1.r - c2.r)) {
        const a = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d);
        const hDist = Math.sqrt(Math.max(0, c1.r * c1.r - a * a));
        const xm = c1.x + (a * (c2.x - c1.x)) / d;
        const ym = c1.y + (a * (c2.y - c1.y)) / d;
        const rx = -(c2.y - c1.y) * (hDist / d);
        const ry = (c2.x - c1.x) * (hDist / d);
        for (const pt of [
          [xm + rx, ym + ry],
          [xm - rx, ym - ry],
        ]) {
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();
}

function renderGlitchSlices(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  motionAmt: number,
  seed: number,
) {
  const tick = Math.floor(t * 8);
  const count = 4;
  for (let i = 0; i < count; i++) {
    const r = hash2(i, tick, seed);
    if (r > 0.6) continue;
    const sy = Math.floor(r * h);
    const sh = Math.max(6, Math.floor(hash2(i + 10, tick, seed) * 32));
    const dx = Math.round((hash2(i + 20, tick, seed) - 0.5) * 44 * motionAmt);
    ctx.drawImage(ctx.canvas, 0, sy, w, sh, dx, sy, w, sh);
  }
}

function renderFilmGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  grainAmount: number,
  seed: number,
) {
  const alpha = (grainAmount / 100) * 0.16;
  ctx.save();
  ctx.fillStyle = '#f1f2ef';
  const dots = Math.round((grainAmount / 100) * 900);
  for (let i = 0; i < dots; i++) {
    const x = hash2(i, 1, seed) * w;
    const y = hash2(i, 2, seed) * h;
    ctx.globalAlpha = hash2(i, 3, seed) * alpha;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  ctx.restore();
}

function renderArtworkFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  primary: string,
) {
  const pad = Math.round(Math.min(w, h) * 0.038);
  ctx.save();
  ctx.strokeStyle = '#f1f2ef';
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  // Corner registration ticks
  ctx.strokeStyle = primary;
  ctx.globalAlpha = 0.9;
  const tick = 10;
  ctx.beginPath();
  ctx.moveTo(pad - tick, pad);
  ctx.lineTo(pad + tick, pad);
  ctx.moveTo(pad, pad - tick);
  ctx.lineTo(pad, pad + tick);
  ctx.moveTo(w - pad - tick, h - pad);
  ctx.lineTo(w - pad + tick, h - pad);
  ctx.moveTo(w - pad, h - pad - tick);
  ctx.lineTo(w - pad, h - pad + tick);
  ctx.stroke();
  ctx.restore();
}

export function getAudioLevels(audio: AudioConfig, timeSec: number, realBands?: AudioLevels | null): AudioLevels {
  if (!audio.reactive) {
    return { bass: 0, mid: 0, high: 0, beat: 0 };
  }
  if (realBands) {
    return realBands;
  }
  // Deterministic BPM rhythm clock fallback when audio reactive is active without a playing track
  const period = 60 / Math.max(40, audio.bpm);
  const shifted = Math.max(0, timeSec + audio.beatOffset / 1000);
  const phase = (shifted % period) / period;
  const beat = Math.exp(-phase * 5.2);
  return {
    bass: beat,
    mid: 0.5 + 0.5 * Math.sin(shifted * Math.PI * 2 / period),
    high: Math.max(0, Math.sin(shifted * Math.PI * 4 / period)),
    beat,
  };
}
