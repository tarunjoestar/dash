import { AudioLevels } from './renderer';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private bins: Uint8Array<ArrayBuffer> | null = null;

  loadFile(file: File): string {
    if (this.audioEl) {
      this.audioEl.pause();
      URL.revokeObjectURL(this.audioEl.src);
    }
    const url = URL.createObjectURL(file);
    const audio = new Audio(url);
    audio.loop = true;
    audio.crossOrigin = 'anonymous';
    this.audioEl = audio;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.bins = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    this.sourceNode = this.ctx.createMediaElementSource(audio);
    this.sourceNode.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    return file.name;
  }

  async togglePlay(): Promise<boolean> {
    if (!this.audioEl) return false;
    if (this.ctx?.state === 'suspended') {
      await this.ctx.resume();
    }
    if (this.audioEl.paused) {
      await this.audioEl.play();
      return true;
    }
    this.audioEl.pause();
    return false;
  }

  isPlaying(): boolean {
    return !!this.audioEl && !this.audioEl.paused;
  }

  sample(): AudioLevels | null {
    if (!this.analyser || !this.bins || !this.isPlaying()) return null;
    this.analyser.getByteFrequencyData(this.bins);
    const len = this.bins.length;
    const avg = (start: number, end: number) => {
      let sum = 0;
      const s = Math.max(0, start);
      const e = Math.min(len, end);
      for (let i = s; i < e; i++) sum += this.bins![i];
      return e > s ? sum / ((e - s) * 255) : 0;
    };
    const bass = avg(0, Math.floor(len * 0.14));
    const mid = avg(Math.floor(len * 0.14), Math.floor(len * 0.48));
    const high = avg(Math.floor(len * 0.48), len);
    return { bass, mid, high, beat: bass };
  }

  dispose() {
    this.audioEl?.pause();
    if (this.audioEl?.src) URL.revokeObjectURL(this.audioEl.src);
    this.ctx?.close().catch(() => {});
  }
}
