// Efeitos sonoros sintetizados na hora com Web Audio, sem arquivos. A música de fundo fica em musica.js.
// `sound.muted` cala os efeitos (e a música) nas capturas; a tecla M mexe só na música.

import { fxRng } from './random.js';
import { SOM } from '../config.js';

let AC = null;
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  return AC;
}

// O navegador só libera o áudio depois de uma interação do usuário.
export function unlockAudio() {
  ac();
  if (AC && AC.state === 'suspended') AC.resume();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0) {
  const a = ac(); if (!a || sound.muted) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  vol *= SOM.efeitos;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}

function noise(dur, vol = 0.3, cutoff = 900) {
  const a = ac(); if (!a || sound.muted) return;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (fxRng.next() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  fl.type = 'lowpass'; fl.frequency.value = cutoff; g.gain.value = vol * SOM.efeitos;
  s.buffer = buf; s.connect(fl).connect(g).connect(a.destination); s.start();
}

export const sound = { muted: false };

export const sfx = {
  drum() { tone(150, 0.12, 'triangle', 0.35, 0.5); noise(0.05, 0.12, 2500); },
  chime() { tone(880, 0.25, 'sine', 0.12); tone(1320, 0.3, 'sine', 0.06); },
  thud() { tone(220, 0.18, 'triangle', 0.18, 0.6); },
  crash() { noise(0.45, 0.45, 700); tone(70, 0.4, 'sawtooth', 0.15, 0.5); },
  fail() { tone(220, 0.9, 'sawtooth', 0.12, 0.35); noise(0.8, 0.3, 400); },
  win() { [523, 659, 784, 1046].forEach((fq, i) => setTimeout(() => tone(fq, 0.35, 'triangle', 0.14), i * 130)); }
};
