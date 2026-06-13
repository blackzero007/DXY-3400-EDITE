export type SoundType =
  | 'answer_success'
  | 'answer_fail'
  | 'round_start'
  | 'player_join'
  | 'player_leave'
  | 'chat_message'
  | 'countdown_warning'
  | 'game_end'
  | 'button_click';

interface SoundConfig {
  type: SoundType;
  oscillator: OscillatorType;
  frequency: number;
  duration: number;
  volume: number;
  envelope?: {
    attack: number;
    decay: number;
    sustain: number;
    release: number;
  };
  frequencySweep?: number;
  harmonics?: number[];
}

const SOUND_CONFIGS: Record<SoundType, SoundConfig> = {
  answer_success: {
    type: 'answer_success',
    oscillator: 'sine',
    frequency: 523.25,
    duration: 0.6,
    volume: 0.25,
    envelope: { attack: 0.02, decay: 0.1, sustain: 0.6, release: 0.3 },
    frequencySweep: 880,
    harmonics: [1, 1.25, 1.5],
  },
  answer_fail: {
    type: 'answer_fail',
    oscillator: 'sawtooth',
    frequency: 220,
    duration: 0.35,
    volume: 0.18,
    envelope: { attack: 0.01, decay: 0.15, sustain: 0.4, release: 0.15 },
    frequencySweep: 110,
  },
  round_start: {
    type: 'round_start',
    oscillator: 'triangle',
    frequency: 440,
    duration: 0.5,
    volume: 0.22,
    envelope: { attack: 0.03, decay: 0.1, sustain: 0.7, release: 0.25 },
    harmonics: [1, 2],
  },
  player_join: {
    type: 'player_join',
    oscillator: 'sine',
    frequency: 392,
    duration: 0.3,
    volume: 0.18,
    envelope: { attack: 0.02, decay: 0.08, sustain: 0.5, release: 0.15 },
    harmonics: [1, 1.5],
  },
  player_leave: {
    type: 'player_leave',
    oscillator: 'sine',
    frequency: 330,
    duration: 0.3,
    volume: 0.15,
    envelope: { attack: 0.02, decay: 0.1, sustain: 0.4, release: 0.15 },
    frequencySweep: 220,
  },
  chat_message: {
    type: 'chat_message',
    oscillator: 'sine',
    frequency: 880,
    duration: 0.08,
    volume: 0.12,
    envelope: { attack: 0.005, decay: 0.02, sustain: 0.3, release: 0.05 },
  },
  countdown_warning: {
    type: 'countdown_warning',
    oscillator: 'square',
    frequency: 880,
    duration: 0.15,
    volume: 0.15,
    envelope: { attack: 0.005, decay: 0.02, sustain: 0.5, release: 0.08 },
  },
  game_end: {
    type: 'game_end',
    oscillator: 'triangle',
    frequency: 523.25,
    duration: 0.9,
    volume: 0.22,
    envelope: { attack: 0.05, decay: 0.2, sustain: 0.6, release: 0.5 },
    harmonics: [1, 1.25, 1.5, 2],
  },
  button_click: {
    type: 'button_click',
    oscillator: 'sine',
    frequency: 600,
    duration: 0.06,
    volume: 0.1,
    envelope: { attack: 0.002, decay: 0.01, sustain: 0.2, release: 0.04 },
  },
};

class SoundManager {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = true;
  private volume = 0.7;

  private ensureContext(): AudioContext {
    if (!this.audioContext) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioContext = new AudioCtx();
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = this.enabled ? this.volume : 0;
      this.masterGain.connect(this.audioContext.destination);
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.masterGain) {
      this.masterGain.gain.value = enabled ? this.volume : 0;
    }
    try {
      localStorage.setItem('sound_enabled', enabled ? '1' : '0');
    } catch {
      /* ignore */
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.enabled) {
      this.masterGain.gain.value = this.volume;
    }
    try {
      localStorage.setItem('sound_volume', String(this.volume));
    } catch {
      /* ignore */
    }
  }

  getVolume(): number {
    return this.volume;
  }

  loadSettings() {
    try {
      const savedEnabled = localStorage.getItem('sound_enabled');
      if (savedEnabled !== null) {
        this.enabled = savedEnabled === '1';
      }
      const savedVolume = localStorage.getItem('sound_volume');
      if (savedVolume !== null) {
        this.volume = parseFloat(savedVolume);
      }
    } catch {
      /* ignore */
    }
  }

  play(type: SoundType) {
    if (!this.enabled) return;

    const config = SOUND_CONFIGS[type];
    if (!config) return;

    try {
      const ctx = this.ensureContext();
      if (!this.masterGain) return;

      const now = ctx.currentTime;
      const harmonics = config.harmonics || [1];
      const env = config.envelope || { attack: 0.01, decay: 0.05, sustain: 0.5, release: 0.1 };

      harmonics.forEach((harmonic, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = config.oscillator;
        const baseFreq = config.frequency * harmonic;
        osc.frequency.setValueAtTime(baseFreq, now);

        if (config.frequencySweep) {
          osc.frequency.exponentialRampToValueAtTime(
            Math.max(20, config.frequencySweep * harmonic),
            now + config.duration
          );
        }

        const harmonicVolume = config.volume / (idx + 1);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(harmonicVolume, now + env.attack);
        gain.gain.linearRampToValueAtTime(harmonicVolume * env.sustain, now + env.attack + env.decay);
        gain.gain.setValueAtTime(harmonicVolume * env.sustain, now + config.duration - env.release);
        gain.gain.linearRampToValueAtTime(0, now + config.duration);

        osc.connect(gain);
        gain.connect(this.masterGain!);

        osc.start(now);
        osc.stop(now + config.duration + 0.05);
      });
    } catch (e) {
      console.warn('Failed to play sound:', e);
    }
  }

  unlock() {
    try {
      this.ensureContext();
    } catch {
      /* ignore */
    }
  }
}

export const soundManager = new SoundManager();
