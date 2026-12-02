class SoundEngine {
  private ctx: AudioContext | null = null;
  private alarmIntervalId: number | null = null;
  private activeAlarmKind: 'phase_loss' | 'short_circuit' | null = null;
  private chimeTimeoutIds: number[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playAirportChimeAndAnnouncement(announcementText: string, onComplete?: () => void): void {
    const ctx = this.ensureContext();
    this.clearChimeTimers();

    // Classic 4-note ascending airport PA chime: C5 - E5 - G5 - C6
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const stepMs = 280;

    if (ctx) {
      const now = ctx.currentTime;
      notes.forEach((freq, idx) => {
        const start = now + idx * (stepMs / 1000);
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2, start);

        const overtoneGain = ctx.createGain();
        overtoneGain.gain.setValueAtTime(0.06, start);
        overtoneGain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.85);

        osc.connect(gain);
        overtone.connect(overtoneGain);
        overtoneGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        overtone.start(start);
        osc.stop(start + 0.9);
        overtone.stop(start + 0.9);
      });
    }

    const speechDelay = notes.length * stepMs + 250;
    const tId = window.setTimeout(() => {
      this.speakIndonesian(announcementText, onComplete);
    }, speechDelay);
    this.chimeTimeoutIds.push(tId);
  }

  private speakIndonesian(text: string, onComplete?: () => void): void {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synth) {
      const fallbackId = window.setTimeout(() => onComplete?.(), 3200);
      this.chimeTimeoutIds.push(fallbackId);
      return;
    }

    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';
      utterance.rate = 0.96;
      utterance.pitch = 1.02;

      const voices = synth.getVoices();
      const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
      if (idVoice) {
        utterance.voice = idVoice;
      }

      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        onComplete?.();
      };

      utterance.onend = finish;
      utterance.onerror = finish;
      synth.speak(utterance);

      // Safety fallback in case browser speech engine does not fire onend
      const safetyId = window.setTimeout(finish, 9500);
      this.chimeTimeoutIds.push(safetyId);
    } catch {
      const fallbackId = window.setTimeout(() => onComplete?.(), 3000);
      this.chimeTimeoutIds.push(fallbackId);
    }
  }

  public startAlarm(kind: 'phase_loss' | 'short_circuit'): void {
    if (this.activeAlarmKind === kind && this.alarmIntervalId !== null) return;
    this.stopAlarm();
    this.activeAlarmKind = kind;

    const triggerBeep = () => {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = kind === 'phase_loss' ? 'sawtooth' : 'square';
      const freq = kind === 'phase_loss' ? 680 : 920;
      osc.frequency.setValueAtTime(freq, now);
      if (kind === 'phase_loss') {
        osc.frequency.setValueAtTime(540, now + 0.16);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    };

    triggerBeep();
    this.alarmIntervalId = window.setInterval(triggerBeep, kind === 'phase_loss' ? 1400 : 1100);
  }

  public stopAlarm(): void {
    this.activeAlarmKind = null;
    if (this.alarmIntervalId !== null) {
      window.clearInterval(this.alarmIntervalId);
      this.alarmIntervalId = null;
    }
  }

  public playFeedback(kind: 'door' | 'reset' | 'fix' | 'penalty' | 'success' | 'rfid'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, dur: number, type: OscillatorType, vol = 0.09) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(vol, now + startOffset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.02);
    };

    switch (kind) {
      case 'door':
        playTone(210, 0, 0.09, 'triangle', 0.08);
        playTone(320, 0.04, 0.08, 'sine', 0.05);
        break;
      case 'rfid':
        playTone(1180, 0, 0.07, 'sine', 0.11);
        playTone(1560, 0.08, 0.12, 'sine', 0.11);
        break;
      case 'reset':
        playTone(440, 0, 0.1, 'sine', 0.1);
        playTone(660, 0.09, 0.16, 'sine', 0.1);
        break;
      case 'fix':
        playTone(523.25, 0, 0.1, 'sine', 0.09);
        playTone(783.99, 0.08, 0.18, 'sine', 0.1);
        break;
      case 'penalty':
        playTone(220, 0, 0.14, 'sawtooth', 0.07);
        playTone(170, 0.12, 0.22, 'sawtooth', 0.07);
        break;
      case 'success':
        playTone(523.25, 0, 0.12, 'sine', 0.1);
        playTone(659.25, 0.1, 0.12, 'sine', 0.1);
        playTone(783.99, 0.2, 0.14, 'sine', 0.1);
        playTone(1046.5, 0.32, 0.32, 'sine', 0.12);
        break;
    }
  }

  private clearChimeTimers(): void {
    this.chimeTimeoutIds.forEach((id) => window.clearTimeout(id));
    this.chimeTimeoutIds = [];
  }

  public dispose(): void {
    this.stopAlarm();
    this.clearChimeTimers();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const soundEngine = new SoundEngine();
