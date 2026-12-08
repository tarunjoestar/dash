import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CenterStage } from './components/CenterStage';
import { LeftPanel } from './components/LeftPanel';
import { buildLookDocument, ExportShareModal, LookLibraryModal } from './components/Modals';
import { RightPanel } from './components/RightPanel';
import { CaseStudyPage, ManualPage, PrivacyPage } from './components/SubPages';
import { Topbar } from './components/Topbar';
import { ASPECT_PRESETS } from './data/palettes';
import { applyPreset, BASE_LOOK, PRESETS } from './data/presets';
import { AnalysisResult, StudioAnalyzer } from './engine/analyzer';
import { AudioEngine } from './engine/audioReactive';
import { DEMO_SOURCES, renderDemoSourceCanvas } from './engine/demoSources';
import { getAudioLevels, renderStudioFrame } from './engine/renderer';
import {
  AspectKey,
  BlendMode,
  ColorMode,
  ConnectionMode,
  CustomPresetRecord,
  LookDocument,
  LookState,
  MotionMode,
  PaletteKey,
  PrimitiveType,
  RoutePage,
  StudioMode,
  StudioSettings,
} from './types/studio';

const CUSTOM_PRESETS_KEY = 'dash.custom-presets.v1';

const BASE_PREFIX = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

function parseRoute(pathname: string): { page: RoutePage; mode: StudioMode } {
  const stripped =
    BASE_PREFIX && pathname.startsWith(BASE_PREFIX)
      ? pathname.slice(BASE_PREFIX.length)
      : pathname;
  const parts = stripped.split('/').filter(Boolean);
  const seg = parts[0] === 'en' ? parts[1] || '' : parts[0] || '';
  if (seg === 'easy') return { page: 'studio', mode: 'easy' };
  if (seg === 'manual') return { page: 'manual', mode: 'pro' };
  if (seg === 'privacy') return { page: 'privacy', mode: 'pro' };
  if (seg === 'case-study') return { page: 'case-study', mode: 'pro' };
  return { page: 'studio', mode: 'pro' };
}

function routePath(page: RoutePage, mode: StudioMode): string {
  let sub = '/';
  if (page === 'manual') sub = '/manual';
  else if (page === 'privacy') sub = '/privacy';
  else if (page === 'case-study') sub = '/case-study';
  else if (mode === 'easy') sub = '/easy';
  return `${BASE_PREFIX}${sub}` || '/';
}

export function App() {
  const initial = useMemo(() => parseRoute(window.location.pathname), []);
  const [page, setPage] = useState<RoutePage>(initial.page);
  const [mode, setMode] = useState<StudioMode>(initial.mode);

  const [look, setLook] = useState<LookState>(BASE_LOOK);
  const [past, setPast] = useState<LookState[]>([]);
  const [future, setFuture] = useState<LookState[]>([]);

  const [demoIndex, setDemoIndex] = useState(0);
  const [sourceCredit, setSourceCredit] = useState(DEMO_SOURCES[0].credit);
  const [sourceKind, setSourceKind] = useState<'still' | 'video'>('still');
  const [sourceVersion, setSourceVersion] = useState(0);

  const [compareSource, setCompareSource] = useState(false);
  const [edgeMap, setEdgeMap] = useState(false);
  const [isHeld, setIsHeld] = useState(false);
  const [frameCount, setFrameCount] = useState(1);
  const [statusMessage, setStatusMessage] = useState(
    'DEFAULT SOURCE READY / FORMAT AUTO / STORY 9:16',
  );

  const [looksModalOpen, setLooksModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState<number | null>(null);

  // Easy mode state
  const [rollCount, setRollCount] = useState(0);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [scanSweepKey, setScanSweepKey] = useState(0);

  // Audio state
  const [audioName, setAudioName] = useState<string | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);

  // Custom Presets
  const [customPresets, setCustomPresets] = useState<CustomPresetRecord[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
      return raw ? (JSON.parse(raw) as CustomPresetRecord[]) : [];
    } catch {
      return [];
    }
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sourceRef = useRef<HTMLCanvasElement | HTMLImageElement | HTMLVideoElement>(
    renderDemoSourceCanvas(DEMO_SOURCES[0].id),
  );
  const analysisRef = useRef<AnalysisResult | null>(null);
  const analyzerRef = useRef<StudioAnalyzer | null>(null);
  const audioEngineRef = useRef<AudioEngine | null>(null);
  const analysisCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef<number>(performance.now());
  const lookRef = useRef(look);
  lookRef.current = look;

  // Sync popstate
  useEffect(() => {
    const onPop = () => {
      const parsed = parseRoute(window.location.pathname);
      setPage(parsed.page);
      setMode(parsed.mode);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback(
    (nextPage: RoutePage, nextMode?: StudioMode) => {
      const m = nextMode ?? mode;
      setPage(nextPage);
      if (nextMode) setMode(nextMode);
      const url = routePath(nextPage, m);
      window.history.pushState(null, '', url);
    },
    [mode],
  );

  // Persist custom presets
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(customPresets));
    } catch {
      // ignore storage quota
    }
  }, [customPresets]);

  // Initialize analyzer & audio engine
  useEffect(() => {
    const analyzer = new StudioAnalyzer();
    const audioEngine = new AudioEngine();
    analyzerRef.current = analyzer;
    audioEngineRef.current = audioEngine;
    return () => {
      analyzer.dispose();
      audioEngine.dispose();
    };
  }, []);

  const commitLook = useCallback((updater: (prev: LookState) => LookState, pushHistory = true) => {
    setLook((prev) => {
      const next = updater(prev);
      if (pushHistory) {
        setPast((p) => [...p.slice(-24), prev]);
        setFuture([]);
      }
      return next;
    });
  }, []);

  const handleUpdateLook = useCallback(
    (patch: Partial<LookState>) => {
      commitLook((prev) => ({ ...prev, ...patch, presetId: patch.presetId ?? 'custom' }), false);
    },
    [commitLook],
  );

  const handleUpdateSettings = useCallback(
    (patch: Partial<StudioSettings>) => {
      commitLook(
        (prev) => ({
          ...prev,
          presetId: 'custom',
          settings: { ...prev.settings, ...patch },
        }),
        false,
      );
    },
    [commitLook],
  );

  const handleUpdateAudio = useCallback(
    (patch: Partial<LookState['audio']>) => {
      commitLook((prev) => ({ ...prev, audio: { ...prev.audio, ...patch } }), false);
    },
    [commitLook],
  );

  const handleSelectPreset = useCallback(
    (id: string) => {
      if (id === 'custom') return;
      const preset = PRESETS.find((p) => p.id === id);
      if (!preset) return;
      commitLook((prev) => applyPreset(prev, id));
      setStatusMessage(`PRESET / ${preset.label}`);
    },
    [commitLook],
  );

  const handleFieldRandom = useCallback(() => {
    commitLook((prev) => ({
      ...prev,
      presetId: 'custom',
      seed: Math.floor(Math.random() * 999) + 1,
      settings: {
        ...prev.settings,
        density: Math.round(25 + Math.random() * 65),
        threshold: Math.round(18 + Math.random() * 44),
        contourLevels: Math.round(8 + Math.random() * 20),
      },
    }));
    setStatusMessage('FIELD RANDOMIZED');
  }, [commitLook]);

  const handleRandomizeAll = useCallback(() => {
    const palettes: PaletteKey[] = ['cyan', 'solar', 'mono', 'violet'];
    const primitives: PrimitiveType[] = ['circle', 'square', 'diamond', 'cross', 'bracket', 'mixed'];
    const connections: ConnectionMode[] = ['proximity', 'triangulate', 'contour', 'radial', 'orthogonal', 'hybrid'];
    const motions: MotionMode[] = ['none', 'drift', 'pulse', 'scan', 'parallax', 'orbit', 'wave'];
    const colorModes: ColorMode[] = ['source', 'hybrid', 'duotone'];
    const blends: BlendMode[] = ['screen', 'source-over', 'overlay', 'lighten'];
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

    const useDither = Math.random() < 0.25;
    const useMemory = !useDither && Math.random() < 0.22;
    const useContours = Math.random() < 0.72;

    commitLook((prev) => ({
      ...prev,
      presetId: 'custom',
      paletteKey: pick(palettes),
      primitive: pick(primitives),
      connectionMode: pick(connections),
      motion: pick(motions),
      colorMode: pick(colorModes),
      blendMode: pick(blends),
      seed: Math.floor(Math.random() * 999) + 1,
      settings: {
        ...prev.settings,
        contourField: useContours,
        contourStyle: Math.random() < 0.68 ? 'topographic' : 'engraving',
        contourLevels: Math.round(10 + Math.random() * 18),
        nodeShapes: Math.random() < 0.75,
        network: Math.random() < 0.65,
        circles: Math.random() < 0.45,
        chain: Math.random() < 0.35,
        grid: Math.random() < 0.48,
        ditherPrint: useDither,
        pixelMemory: useMemory,
        spectralCurtain: !useDither && !useMemory && Math.random() < 0.22,
        portraitWindow: !useDither && !useMemory && Math.random() < 0.2,
        density: Math.round(28 + Math.random() * 60),
        threshold: Math.round(20 + Math.random() * 40),
        scanlines: Math.random() < 0.45 ? Math.round(Math.random() * 48) : 0,
      },
    }));
    setStatusMessage('RANDOMIZED ALL PARAMETERS');
  }, [commitLook]);

  const handleRoll = useCallback(() => {
    const nextRoll = rollCount + 1;
    setRollCount(nextRoll);
    setShowOnboarding(false);
    setScanSweepKey((k) => k + 1);
    if (nextRoll % 3 === 1) {
      const preset = PRESETS[(nextRoll + Math.floor(Math.random() * PRESETS.length)) % PRESETS.length];
      commitLook((prev) => ({
        ...applyPreset(prev, preset.id),
        seed: Math.floor(Math.random() * 999) + 1,
      }));
      setStatusMessage(`WORLD ${String(nextRoll).padStart(3, '0')} / ${preset.label}`);
    } else {
      handleRandomizeAll();
      setStatusMessage(`WORLD ${String(nextRoll).padStart(3, '0')} / GENERATED`);
    }
  }, [rollCount, commitLook, handleRandomizeAll]);

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const last = p[p.length - 1];
      setFuture((f) => [look, ...f]);
      setLook(last);
      setStatusMessage('UNDO APPLIED');
      return p.slice(0, -1);
    });
  }, [look]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const [next, ...rest] = f;
      setPast((p) => [...p, look]);
      setLook(next);
      setStatusMessage('REDO APPLIED');
      return rest;
    });
  }, [look]);

  // Source switching & upload
  const handleNextSample = useCallback(() => {
    const nextIdx = (demoIndex + 1) % DEMO_SOURCES.length;
    setDemoIndex(nextIdx);
    const meta = DEMO_SOURCES[nextIdx];
    if (meta.imageUrl) {
      const img = new Image();
      img.onload = () => {
        sourceRef.current = img;
        setSourceCredit(meta.credit);
        setSourceKind('still');
        setSourceVersion((v) => v + 1);
        setStatusMessage(`ARCHIVE SOURCE / ${meta.label}`);
      };
      img.src = meta.imageUrl;
      return;
    }
    sourceRef.current = renderDemoSourceCanvas(meta.id);
    setSourceCredit(meta.credit);
    setSourceKind('still');
    setSourceVersion((v) => v + 1);
    setStatusMessage(`ARCHIVE SOURCE / ${meta.label}`);
  }, [demoIndex]);

  const handleFile = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.src = url;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.onloadeddata = () => {
        video.play().catch(() => {});
        sourceRef.current = video;
        setSourceCredit(file.name.toUpperCase());
        setSourceKind('video');
        setSourceVersion((v) => v + 1);
        setStatusMessage(`VIDEO SOURCE READY / ${file.name.toUpperCase()}`);
      };
    } else {
      const img = new Image();
      img.onload = () => {
        sourceRef.current = img;
        setSourceCredit(file.name.toUpperCase());
        setSourceKind('still');
        setSourceVersion((v) => v + 1);
        setStatusMessage(`IMAGE SOURCE READY / ${file.name.toUpperCase()}`);
      };
      img.src = url;
    }
  }, []);

  // Re-run Web Worker contour & edge analysis when relevant params change
  const runWorkerAnalysis = useCallback(() => {
    const analyzer = analyzerRef.current;
    const src = sourceRef.current;
    if (!analyzer || !src) return;

    const aspect = ASPECT_PRESETS[look.aspectKey];
    const aw = 144;
    const ah = Math.max(96, Math.round(aw * (aspect.height / aspect.width)));

    if (!analysisCanvasRef.current) {
      analysisCanvasRef.current = document.createElement('canvas');
    }
    const ac = analysisCanvasRef.current;
    ac.width = aw;
    ac.height = ah;
    const actx = ac.getContext('2d', { willReadFrequently: true })!;

    const sw =
      src instanceof HTMLVideoElement
        ? src.videoWidth || aw
        : src instanceof HTMLImageElement
          ? src.naturalWidth || aw
          : src.width;
    const sh =
      src instanceof HTMLVideoElement
        ? src.videoHeight || ah
        : src instanceof HTMLImageElement
          ? src.naturalHeight || ah
          : src.height;
    if (!sw || !sh) return;

    const scale = Math.max(aw / sw, ah / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    actx.drawImage(src, (aw - dw) * 0.5, (ah - dh) * 0.5, dw, dh);
    const pixels = actx.getImageData(0, 0, aw, ah).data;

    analyzer
      .analyze({
        width: aw,
        height: ah,
        pixels,
        contourLevels: look.settings.contourLevels,
        contourDetail: look.settings.contourDetail,
        density: look.settings.density,
        threshold: look.settings.threshold,
        seed: look.seed,
        objectConfidence: look.settings.objectConfidence,
      })
      .then((res) => {
        analysisRef.current = res;
      });
  }, [
    look.aspectKey,
    look.settings.contourLevels,
    look.settings.contourDetail,
    look.settings.density,
    look.settings.threshold,
    look.settings.objectConfidence,
    look.seed,
    sourceVersion,
  ]);

  useEffect(() => {
    runWorkerAnalysis();
  }, [runWorkerAnalysis]);

  // Animation & Canvas Render Loop
  useEffect(() => {
    if (page !== 'studio') return;
    let rafId = 0;
    let tick = 0;

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const curLook = lookRef.current;
          const timeSec = (now - startTimeRef.current) / 1000;
          if (sourceKind === 'video' && tick % 6 === 0) {
            runWorkerAnalysis();
          }
          const realBands = audioEngineRef.current?.sample() ?? null;
          const audioLevels = getAudioLevels(curLook.audio, timeSec, realBands);

          renderStudioFrame(ctx, {
            look: curLook,
            source: sourceRef.current,
            analysis: analysisRef.current,
            timeSec,
            compareSource,
            edgeMap,
            audioLevels,
          });
        }
      }

      tick++;
      if (!isHeld) {
        if (tick % 4 === 0) {
          setFrameCount((f) => (f % 9999) + 1);
        }
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [page, isHeld, compareSource, edgeMap, sourceKind, look, sourceVersion, runWorkerAnalysis]);

  // Exports
  const handleExportPng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dash-${look.presetId}-seed${look.seed}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMessage('EXPORTED STILL PNG');
    }, 'image/png');
  }, [look.presetId, look.seed]);

  const handleExportVideo = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || recordingProgress !== null) return;
    const durationMs = look.recordDuration * 1000;
    const stream = canvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/mp4')
      ? 'video/mp4'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dash-${look.presetId}-${look.recordDuration}s.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      setRecordingProgress(null);
      setStatusMessage(`EXPORTED ${ext.toUpperCase()} CLIP`);
    };

    recorder.start();
    setRecordingProgress(0.02);
    const start = performance.now();
    const timer = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / durationMs);
      setRecordingProgress(p);
      if (p >= 1) {
        window.clearInterval(timer);
        if (recorder.state !== 'inactive') recorder.stop();
      }
    }, 100);
  }, [look.presetId, look.recordDuration, recordingProgress]);

  const handleSavePreset = useCallback(
    (name: string) => {
      const doc = buildLookDocument(look, name);
      const record: CustomPresetRecord = {
        id: `custom-${Date.now()}`,
        name: doc.name,
        createdAt: new Date().toISOString(),
        document: doc,
      };
      setCustomPresets((prev) => [record, ...prev].slice(0, 50));
    },
    [look],
  );

  const handleApplyPresetDoc = useCallback(
    (doc: LookDocument) => {
      commitLook((prev) => ({
        ...prev,
        ...doc.look,
        presetId: 'custom',
        settings: { ...prev.settings, ...doc.look.settings },
      }));
      setStatusMessage(`LOADED LOOK / ${doc.name}`);
      setLooksModalOpen(false);
    },
    [commitLook],
  );

  return (
    <div className="studio-shell">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />

      <Topbar
        mode={mode}
        page={page}
        sourceKind={sourceKind}
        sourceCredit={sourceCredit}
        onNavigate={navigate}
        onPickSource={() => fileInputRef.current?.click()}
        onOpenShare={() => setShareModalOpen(true)}
      />

      {page === 'manual' && <ManualPage onNavigate={navigate} />}
      {page === 'privacy' && <PrivacyPage onNavigate={navigate} />}
      {page === 'case-study' && <CaseStudyPage onNavigate={navigate} />}

      {page === 'studio' && mode === 'easy' && (
        <CenterStage
          mode="easy"
          look={look}
          canvasRef={canvasRef}
          frameCount={frameCount}
          statusMessage={statusMessage}
          compareSource={compareSource}
          edgeMap={edgeMap}
          isHeld={isHeld}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          customCount={customPresets.length}
          rollCount={rollCount}
          showOnboarding={showOnboarding}
          scanSweepKey={scanSweepKey}
          onSelectPreset={handleSelectPreset}
          onOpenLooks={() => setLooksModalOpen(true)}
          onFieldRandom={handleFieldRandom}
          onRandomizeAll={handleRandomizeAll}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onToggleCompare={() => setCompareSource((v) => !v)}
          onToggleEdgeMap={() => setEdgeMap((v) => !v)}
          onToggleHold={() => setIsHeld((v) => !v)}
          onPickFile={() => fileInputRef.current?.click()}
          onNextSample={handleNextSample}
          onRoll={handleRoll}
          onDismissOnboarding={() => setShowOnboarding(false)}
          onChangeAspect={(a: AspectKey) => handleUpdateLook({ aspectKey: a })}
          onExportPng={handleExportPng}
          onOpenShare={() => setShareModalOpen(true)}
        />
      )}

      {page === 'studio' && mode === 'pro' && (
        <div className="studio-grid">
          <LeftPanel
            look={look}
            onUpdateLook={handleUpdateLook}
            onUpdateSettings={handleUpdateSettings}
            onPickFile={() => fileInputRef.current?.click()}
            onDropFile={handleFile}
            onNextSample={handleNextSample}
          />

          <CenterStage
            mode="pro"
            look={look}
            canvasRef={canvasRef}
            frameCount={frameCount}
            statusMessage={statusMessage}
            compareSource={compareSource}
            edgeMap={edgeMap}
            isHeld={isHeld}
            canUndo={past.length > 0}
            canRedo={future.length > 0}
            customCount={customPresets.length}
            rollCount={rollCount}
            showOnboarding={showOnboarding}
            scanSweepKey={scanSweepKey}
            onSelectPreset={handleSelectPreset}
            onOpenLooks={() => setLooksModalOpen(true)}
            onFieldRandom={handleFieldRandom}
            onRandomizeAll={handleRandomizeAll}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onToggleCompare={() => setCompareSource((v) => !v)}
            onToggleEdgeMap={() => setEdgeMap((v) => !v)}
            onToggleHold={() => setIsHeld((v) => !v)}
            onPickFile={() => fileInputRef.current?.click()}
            onNextSample={handleNextSample}
            onRoll={handleRoll}
            onDismissOnboarding={() => setShowOnboarding(false)}
            onChangeAspect={(a: AspectKey) => handleUpdateLook({ aspectKey: a })}
            onExportPng={handleExportPng}
            onOpenShare={() => setShareModalOpen(true)}
          />

          <RightPanel
            look={look}
            audioName={audioName}
            audioPlaying={audioPlaying}
            onUpdateLook={handleUpdateLook}
            onUpdateSettings={handleUpdateSettings}
            onUpdateAudio={handleUpdateAudio}
            onUploadAudio={(f) => {
              const name = audioEngineRef.current?.loadFile(f) ?? f.name;
              setAudioName(name);
              handleUpdateAudio({ reactive: true });
              audioEngineRef.current?.togglePlay().then((playing) => setAudioPlaying(playing));
            }}
            onToggleAudioPlay={() => {
              audioEngineRef.current?.togglePlay().then((playing) => setAudioPlaying(playing));
            }}
            onOpenShare={() => setShareModalOpen(true)}
            onExportPng={handleExportPng}
            onExportVideo={handleExportVideo}
            onNavigate={(p) => navigate(p)}
          />
        </div>
      )}

      <LookLibraryModal
        open={looksModalOpen}
        look={look}
        customPresets={customPresets}
        onClose={() => setLooksModalOpen(false)}
        onSavePreset={handleSavePreset}
        onDeletePreset={(id) => setCustomPresets((p) => p.filter((x) => x.id !== id))}
        onApplyPresetDoc={handleApplyPresetDoc}
      />

      <ExportShareModal
        open={shareModalOpen}
        look={look}
        canvasRef={canvasRef}
        recordingProgress={recordingProgress}
        onClose={() => setShareModalOpen(false)}
        onExportPng={handleExportPng}
        onExportVideo={handleExportVideo}
      />
    </div>
  );
}

export default App;
