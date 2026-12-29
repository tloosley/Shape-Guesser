import { getSave } from '../state/store.ts';

type Tone = { frequency: number; at: number; length: number; type?: OscillatorType };

const TONES = {
  right: [
    { frequency: 523.25, at: 0, length: 0.12 },
    { frequency: 659.25, at: 0.09, length: 0.12 },
    { frequency: 783.99, at: 0.18, length: 0.22 },
  ],
  wrong: [
    { frequency: 196, at: 0, length: 0.14, type: 'triangle' },
    { frequency: 155.56, at: 0.12, length: 0.2, type: 'triangle' },
  ],
  hint: [{ frequency: 440, at: 0, length: 0.1 }],
  win: [
    { frequency: 523.25, at: 0, length: 0.14 },
    { frequency: 659.25, at: 0.12, length: 0.14 },
    { frequency: 783.99, at: 0.24, length: 0.14 },
    { frequency: 1046.5, at: 0.36, length: 0.4 },
  ],
} satisfies Record<string, Tone[]>;

const BUZZ: Record<keyof typeof TONES, number | number[]> = { right: 30, wrong: [40, 40, 40], hint: 10, win: [30, 40, 30, 40, 80] };

let context: AudioContext | undefined;

/** Plays the sound and vibration for an event, as far as the settings and device allow. */
export function react(event: keyof typeof TONES): void {
  const { sound, vibration } = getSave().settings;
  if (vibration && typeof navigator.vibrate === 'function') navigator.vibrate(BUZZ[event]);
  if (!sound || typeof AudioContext === 'undefined') return;
  context ??= new AudioContext();
  const audio = context;
  void audio.resume();
  for (const tone of TONES[event] as Tone[]) {
    const start = audio.currentTime + tone.at;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = tone.type ?? 'sine';
    oscillator.frequency.value = tone.frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.16, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.length);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + tone.length + 0.02);
  }
}
