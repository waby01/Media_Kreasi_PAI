// Synthesized Web Audio sound effects — zero asset dependencies, works offline.
// Global mute state persists in localStorage and notifies subscribers (Navbar toggle).

type ToneType = "sine" | "square" | "sawtooth" | "triangle";

class SoundManager {
  private ctx: AudioContext | null = null;
  private _muted =
    typeof localStorage !== "undefined" && localStorage.getItem("kreasi-pai-muted") === "1";
  private listeners = new Set<(muted: boolean) => void>();

  isMuted(): boolean {
    return this._muted;
  }

  setMuted(muted: boolean): void {
    this._muted = muted;
    localStorage.setItem("kreasi-pai-muted", muted ? "1" : "0");
    this.listeners.forEach((l) => l(muted));
  }

  toggleMute(): boolean {
    this.setMuted(!this._muted);
    return this._muted;
  }

  subscribe(listener: (muted: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private ac(): AudioContext | null {
    if (this._muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: ToneType = "sine", gain = 0.12, when = 0, freqEnd?: number): void {
    const ctx = this.ac();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** Wheel segment tick — short 1200Hz square blip. */
  tick(): void {
    this.tone(1200, 0.045, "square", 0.045);
  }

  /** UI click — soft low blip. */
  click(): void {
    this.tone(620, 0.06, "sine", 0.07);
  }

  /** Correct chime — sine 880Hz → 1320Hz. */
  correct(): void {
    this.tone(880, 0.12, "sine", 0.12);
    this.tone(1320, 0.2, "sine", 0.12, 0.1);
  }

  /** Wrong buzz — soft sawtooth 180Hz. */
  wrong(): void {
    this.tone(180, 0.26, "sawtooth", 0.09);
  }

  /** Victory fanfare — rising C-major arpeggio. */
  win(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, 0.22, "triangle", 0.13, i * 0.13));
    this.tone(1046.5, 0.5, "sine", 0.1, 0.55);
  }
}

export const sound = new SoundManager();
