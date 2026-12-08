import { SourceItem } from '../types/studio';

export const DEMO_SOURCES: SourceItem[] = [
  {
    id: 'valeria-portrait',
    label: 'VALERIA LENDEL / STUDIO ARCHIVE',
    credit: 'VALERIA LENDEL / UNSPLASH',
    kind: 'still',
    width: 810,
    height: 1440,
  },
  {
    id: 'archive-portrait-06',
    label: 'PORTRAIT STUDY / STUDIO ARCHIVE',
    credit: 'STUDIO ARCHIVE 06',
    kind: 'still',
    width: 810,
    height: 1440,
    imageUrl: `${import.meta.env.BASE_URL}demo/archive-06.jpg`,
  },
  {
    id: 'obsidian-bust',
    label: 'MARBLE STUDY 02 / ARCHIVE',
    credit: 'STUDIO ARCHIVE 02',
    kind: 'still',
    width: 810,
    height: 1440,
  },
  {
    id: 'brutalist-arch',
    label: 'OCULUS CONCRETE / ARCHIVE',
    credit: 'STUDIO ARCHIVE 03',
    kind: 'still',
    width: 810,
    height: 1440,
  },
  {
    id: 'solar-figure',
    label: 'SOLAR SILHOUETTE / ARCHIVE',
    credit: 'STUDIO ARCHIVE 04',
    kind: 'still',
    width: 810,
    height: 1440,
  },
  {
    id: 'kinetic-glass',
    label: 'REFRACTIVE GLASS / ARCHIVE',
    credit: 'STUDIO ARCHIVE 05',
    kind: 'still',
    width: 810,
    height: 1440,
  },
];

/**
 * Generates rich, CORS-free photographic-grade procedural studio canvases
 * with smooth luminance gradients, sculpted depth, and fine tonal detail
 * so contour lines, Sobel edge extraction, dithering, and pixel memory
 * produce gallery-quality results out of the box.
 */
export function renderDemoSourceCanvas(sourceId: string, w = 720, h = 1280): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (sourceId === 'obsidian-bust') {
    drawSculptureStudy(ctx, w, h);
  } else if (sourceId === 'brutalist-arch') {
    drawBrutalistConcrete(ctx, w, h);
  } else if (sourceId === 'solar-figure') {
    drawSolarSilhouette(ctx, w, h);
  } else if (sourceId === 'kinetic-glass') {
    drawRefractiveGlass(ctx, w, h);
  } else {
    drawEditorialPortrait(ctx, w, h);
  }

  return canvas;
}

function drawEditorialPortrait(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Neutral warm studio backdrop with subtle softbox falloff
  const bg = ctx.createRadialGradient(w * 0.42, h * 0.34, w * 0.08, w * 0.5, h * 0.52, h * 0.78);
  bg.addColorStop(0, '#c2bebd');
  bg.addColorStop(0.55, '#aba8a9');
  bg.addColorStop(1, '#848285');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle backdrop studio shadow on right
  const shadow = ctx.createLinearGradient(w * 0.35, 0, w, h);
  shadow.addColorStop(0, 'rgba(0,0,0,0)');
  shadow.addColorStop(1, 'rgba(30,28,32,0.22)');
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.48;
  const cy = h * 0.62;

  ctx.save();
  // Hair back mass (sculpted dark wave)
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.08, cy - h * 0.14);
  ctx.bezierCurveTo(cx + w * 0.05, cy - h * 0.21, cx + w * 0.26, cy - h * 0.16, cx + w * 0.28, cy + h * 0.04);
  ctx.bezierCurveTo(cx + w * 0.32, cy + h * 0.22, cx + w * 0.25, cy + h * 0.38, cx + w * 0.14, cy + h * 0.42);
  ctx.lineTo(cx - w * 0.04, cy + h * 0.38);
  ctx.closePath();
  const hairGrad = ctx.createLinearGradient(cx - w * 0.1, cy - h * 0.2, cx + w * 0.3, cy + h * 0.4);
  hairGrad.addColorStop(0, '#1e1b1d');
  hairGrad.addColorStop(0.4, '#111012');
  hairGrad.addColorStop(1, '#1a181b');
  ctx.fillStyle = hairGrad;
  ctx.fill();

  // Turtleneck sweater torso & collar
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.28, h);
  ctx.bezierCurveTo(cx - w * 0.25, cy + h * 0.22, cx - w * 0.18, cy + h * 0.14, cx - w * 0.09, cy + h * 0.1);
  ctx.lineTo(cx - w * 0.08, cy + h * 0.02);
  ctx.lineTo(cx + w * 0.06, cy + h * 0.05);
  ctx.bezierCurveTo(cx + w * 0.15, cy + h * 0.18, cx + w * 0.2, cy + h * 0.3, cx + w * 0.18, h);
  ctx.closePath();
  const knitGrad = ctx.createLinearGradient(cx - w * 0.26, cy + h * 0.05, cx + w * 0.18, h);
  knitGrad.addColorStop(0, '#dedbd8');
  knitGrad.addColorStop(0.45, '#bfbbb8');
  knitGrad.addColorStop(1, '#8c8886');
  ctx.fillStyle = knitGrad;
  ctx.fill();

  // Knit folds & collar rim
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    const yOff = cy + h * (0.08 + i * 0.045);
    ctx.moveTo(cx - w * 0.22 + i * 6, yOff + h * 0.05);
    ctx.quadraticCurveTo(cx - w * 0.04, yOff - h * 0.015, cx + w * 0.12, yOff + h * 0.08);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,252,248,0.22)' : 'rgba(40,36,38,0.24)';
    ctx.lineWidth = w * 0.012;
    ctx.stroke();
  }

  // Neck
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.075, cy + h * 0.04);
  ctx.lineTo(cx - w * 0.095, cy - h * 0.04);
  ctx.lineTo(cx + w * 0.03, cy - h * 0.02);
  ctx.lineTo(cx + w * 0.035, cy + h * 0.06);
  ctx.closePath();
  const neckGrad = ctx.createLinearGradient(cx - w * 0.1, cy - h * 0.04, cx + w * 0.04, cy + h * 0.05);
  neckGrad.addColorStop(0, '#c8a797');
  neckGrad.addColorStop(0.65, '#9d7c6d');
  neckGrad.addColorStop(1, '#6d5248');
  ctx.fillStyle = neckGrad;
  ctx.fill();

  // Tilted head & sculpted profile
  ctx.save();
  ctx.translate(cx - w * 0.04, cy - h * 0.09);
  ctx.rotate(-0.34);

  // Face silhouette
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.118, h * 0.088, 0, 0, Math.PI * 2);
  const skinGrad = ctx.createRadialGradient(-w * 0.04, -h * 0.02, w * 0.015, 0, 0, w * 0.14);
  skinGrad.addColorStop(0, '#ead0c1');
  skinGrad.addColorStop(0.5, '#cfa997');
  skinGrad.addColorStop(0.85, '#a07969');
  skinGrad.addColorStop(1, '#6b4d42');
  ctx.fillStyle = skinGrad;
  ctx.fill();

  // Nose bridge + cheekbone highlight
  ctx.beginPath();
  ctx.moveTo(-w * 0.09, -h * 0.025);
  ctx.quadraticCurveTo(-w * 0.125, -h * 0.005, -w * 0.105, h * 0.018);
  ctx.lineTo(-w * 0.07, h * 0.028);
  ctx.fillStyle = '#dcbba9';
  ctx.fill();

  // Soft cheek shadow
  const cheekShadow = ctx.createRadialGradient(w * 0.015, h * 0.02, 2, w * 0.015, h * 0.02, w * 0.07);
  cheekShadow.addColorStop(0, 'rgba(92,58,48,0.45)');
  cheekShadow.addColorStop(1, 'rgba(92,58,48,0)');
  ctx.fillStyle = cheekShadow;
  ctx.fillRect(-w * 0.1, -h * 0.05, w * 0.2, h * 0.12);

  // Closed eye lashes + brow
  ctx.strokeStyle = '#2d211d';
  ctx.lineWidth = w * 0.0055;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.065, -h * 0.028);
  ctx.quadraticCurveTo(-w * 0.03, -h * 0.038, w * 0.008, -h * 0.024);
  ctx.stroke();

  ctx.lineWidth = w * 0.004;
  ctx.beginPath();
  ctx.moveTo(-w * 0.058, -h * 0.01);
  ctx.quadraticCurveTo(-w * 0.025, -h * 0.002, w * 0.005, -h * 0.009);
  ctx.stroke();

  // Lips
  ctx.beginPath();
  ctx.moveTo(-w * 0.088, h * 0.038);
  ctx.quadraticCurveTo(-w * 0.062, h * 0.032, -w * 0.042, h * 0.04);
  ctx.quadraticCurveTo(-w * 0.064, h * 0.052, -w * 0.088, h * 0.038);
  ctx.fillStyle = '#8b4e49';
  ctx.fill();

  // Front hair wave framing crown & temple
  ctx.beginPath();
  ctx.moveTo(-w * 0.07, -h * 0.082);
  ctx.bezierCurveTo(w * 0.04, -h * 0.105, w * 0.145, -h * 0.055, w * 0.135, h * 0.065);
  ctx.bezierCurveTo(w * 0.08, h * 0.075, w * 0.04, h * 0.02, w * 0.035, -h * 0.045);
  ctx.closePath();
  ctx.fillStyle = '#151315';
  ctx.fill();

  ctx.restore();

  // Fine hair strands for edge richness
  ctx.strokeStyle = 'rgba(245, 240, 236, 0.12)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    const startX = cx + w * (0.04 + (i % 6) * 0.032);
    const startY = cy - h * 0.14 + Math.floor(i / 6) * h * 0.06;
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(
      startX + w * 0.08,
      startY + h * 0.1,
      startX + w * 0.02,
      startY + h * 0.22,
      startX + w * 0.05,
      startY + h * 0.34,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawSculptureStudy(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.38, w * 0.05, w * 0.5, h * 0.5, h * 0.72);
  bg.addColorStop(0, '#3a3f46');
  bg.addColorStop(0.55, '#1d2024');
  bg.addColorStop(1, '#0d0f12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Geometric pedestal
  const pedGrad = ctx.createLinearGradient(w * 0.24, h * 0.7, w * 0.76, h);
  pedGrad.addColorStop(0, '#cfd2d4');
  pedGrad.addColorStop(0.45, '#6a6f75');
  pedGrad.addColorStop(1, '#1c1f24');
  ctx.fillStyle = pedGrad;
  ctx.fillRect(w * 0.25, h * 0.72, w * 0.5, h * 0.28);

  // Sculpted classical sphere + torus forms
  for (let i = 0; i < 3; i++) {
    const ry = h * (0.56 - i * 0.14);
    const r = w * (0.24 - i * 0.045);
    const sg = ctx.createRadialGradient(w * 0.42, ry - r * 0.35, r * 0.08, w * 0.5, ry, r);
    sg.addColorStop(0, '#f5f4f0');
    sg.addColorStop(0.45, '#9ea3a8');
    sg.addColorStop(0.85, '#2b2f35');
    sg.addColorStop(1, '#101215');
    ctx.beginPath();
    ctx.arc(w * 0.5, ry, r, 0, Math.PI * 2);
    ctx.fillStyle = sg;
    ctx.fill();
  }
}

function drawBrutalistConcrete(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#1f2328');
  bg.addColorStop(0.5, '#595f66');
  bg.addColorStop(1, '#14171a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Architectural diagonal planes
  const planes = [
    [[0, 0], [w * 0.78, 0], [w * 0.42, h * 0.65], [0, h * 0.45], '#d9dce0', '#5a6066'],
    [[w * 0.55, h * 0.18], [w, h * 0.06], [w, h], [w * 0.32, h], '#8c9299', '#1b1e22'],
    [[0, h * 0.48], [w * 0.46, h * 0.66], [w * 0.28, h], [0, h], '#44484d', '#141619'],
  ] as const;

  for (const [p1, p2, p3, p4, c1, c2] of planes) {
    const g = ctx.createLinearGradient(p1[0], p1[1], p3[0], p3[1]);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p3[0], p3[1]);
    ctx.lineTo(p4[0], p4[1]);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
  }

  // Oculus skylight
  const oc = ctx.createRadialGradient(w * 0.52, h * 0.34, w * 0.02, w * 0.52, h * 0.34, w * 0.22);
  oc.addColorStop(0, '#ffffff');
  oc.addColorStop(0.65, '#cfd3d7');
  oc.addColorStop(1, '#262a2e');
  ctx.beginPath();
  ctx.arc(w * 0.52, h * 0.34, w * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = oc;
  ctx.fill();
}

function drawSolarSilhouette(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.44, w * 0.06, w * 0.5, h * 0.5, h * 0.72);
  bg.addColorStop(0, '#ffdfb0');
  bg.addColorStop(0.32, '#f07d42');
  bg.addColorStop(0.68, '#4a1b1e');
  bg.addColorStop(1, '#0e090c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Solar disc
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.42, w * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 236, 198, 0.78)';
  ctx.fill();

  // Backlit head + shoulders
  ctx.fillStyle = '#120b0d';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.43, w * 0.125, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.14, h);
  ctx.bezierCurveTo(w * 0.18, h * 0.66, w * 0.36, h * 0.56, w * 0.5, h * 0.56);
  ctx.bezierCurveTo(w * 0.64, h * 0.56, w * 0.82, h * 0.66, w * 0.86, h);
  ctx.closePath();
  ctx.fill();
}

function drawRefractiveGlass(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#09151c');
  bg.addColorStop(0.5, '#193b47');
  bg.addColorStop(1, '#060a0e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 7; i++) {
    const y = h * (0.15 + i * 0.11);
    const grad = ctx.createLinearGradient(0, y - 80, w, y + 80);
    grad.addColorStop(0, 'rgba(100, 223, 230, 0.06)');
    grad.addColorStop(0.45, 'rgba(241, 242, 239, 0.75)');
    grad.addColorStop(0.58, 'rgba(100, 223, 230, 0.42)');
    grad.addColorStop(1, 'rgba(10, 18, 24, 0.12)');
    ctx.beginPath();
    ctx.moveTo(-w * 0.1, y);
    ctx.bezierCurveTo(w * 0.28, y - h * 0.14, w * 0.72, y + h * 0.14, w * 1.1, y - h * 0.04);
    ctx.lineTo(w * 1.1, y + h * 0.08);
    ctx.bezierCurveTo(w * 0.72, y + h * 0.22, w * 0.28, y - h * 0.06, -w * 0.1, y + h * 0.08);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }
}
