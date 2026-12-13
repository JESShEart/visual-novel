/**
 * All the game's sound: music, sound effects and voices, each on its own volume,
 * under one master volume and mute (Options > Audio).
 *
 * Browsers block audio until the player first clicks or presses a key, so the
 * audio context starts then and whatever music is wanted fades in. Music and
 * voices stream through <audio> elements routed into Web Audio, because iOS
 * ignores an <audio> element's own volume. Sound effects are synthesized, so
 * they have no files or licenses to track.
 */
import {useEffect} from 'react';
import {ISettings} from '../engine/settings/Settings';
import {assetUrl} from './assets';
import {getSettings, subscribeSettings} from './settingsStore';

const FADE_SECONDS = 1.2;
/** Music sits a little under the effects and voices at the same setting. */
const MUSIC_LEVEL = 0.7;

interface IAudio {
  readonly ctx: AudioContext;
  readonly master: GainNode;
  readonly music: GainNode;
  readonly sfx: GainNode;
  readonly voice: GainNode;
}

interface ITrack {
  readonly id: string;
  readonly element: HTMLAudioElement;
  readonly gain: GainNode;
  pauseTimer?: number;
}

let audio: IAudio | undefined;
let wantedMusic: string | undefined;
let current: ITrack | undefined;
const tracks = new Map<string, ITrack>();
let voiceElement: HTMLAudioElement | undefined;

/** Volume sliders feel even when the level follows their square. */
const curve = (value: number) => value ** 2;

export function audioLevels(settings: ISettings) {
  const {master, music, sfx, voice, muted} = settings.audio;
  return {master: muted ? 0 : curve(master), music: MUSIC_LEVEL * curve(music), sfx: curve(sfx), voice: curve(voice)};
}

function applyLevels(): void {
  if (!audio) { return; }
  const l = audioLevels(getSettings());
  const now = audio.ctx.currentTime;
  audio.master.gain.setTargetAtTime(l.master, now, 0.05);
  audio.music.gain.setTargetAtTime(l.music, now, 0.05);
  audio.sfx.gain.setTargetAtTime(l.sfx, now, 0.05);
  audio.voice.gain.setTargetAtTime(l.voice, now, 0.05);
}

function track(id: string): ITrack | undefined {
  if (!audio) { return undefined; }
  const url = assetUrl('music', id);
  if (!url) { return undefined; }
  let found = tracks.get(id);
  if (!found) {
    const element = new Audio(url);
    element.loop = true;
    element.preload = 'auto';
    const gain = audio.ctx.createGain();
    gain.gain.value = 0;
    audio.ctx.createMediaElementSource(element).connect(gain).connect(audio.music);
    found = {element, gain, id};
    tracks.set(id, found);
  }
  return found;
}

function rampTo(t: ITrack, value: number): void {
  if (!audio) { return; }
  const now = audio.ctx.currentTime;
  t.gain.gain.cancelScheduledValues(now);
  t.gain.gain.setValueAtTime(t.gain.gain.value, now);
  t.gain.gain.linearRampToValueAtTime(value, now + FADE_SECONDS);
}

function syncMusic(): void {
  if (!audio) { return; }
  const target = document.hidden ? undefined : wantedMusic;
  if (current?.id === target) { return; }
  if (current) {
    const old = current;
    rampTo(old, 0);
    window.clearTimeout(old.pauseTimer);
    old.pauseTimer = window.setTimeout(() => old.element.pause(), FADE_SECONDS * 1000 + 100);
  }
  current = target ? track(target) : undefined;
  if (current) {
    window.clearTimeout(current.pauseTimer);
    // a file that won't play just leaves the music silent
    current.element.play().catch(() => undefined);
    rampTo(current, 1);
  }
}

/** Starts the audio on the first press or key, as browsers require. Called once, from index.tsx. */
export function startAudioOnFirstGesture(): void {
  if (typeof window === 'undefined' || !('AudioContext' in window)) { return; }
  const start = () => {
    if (!audio) {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.connect(ctx.destination);
      const bus = () => { const gain = ctx.createGain(); gain.connect(master); return gain; };
      audio = {ctx, master, music: bus(), sfx: bus(), voice: bus()};
      const l = audioLevels(getSettings());
      master.gain.value = l.master;
      audio.music.gain.value = l.music;
      audio.sfx.gain.value = l.sfx;
      audio.voice.gain.value = l.voice;
      subscribeSettings(applyLevels);
      document.addEventListener('visibilitychange', syncMusic);
      syncMusic();
    }
    void audio.ctx.resume();
  };
  window.addEventListener('pointerdown', start, {capture: true, once: true});
  window.addEventListener('keydown', start, {capture: true, once: true});
}

/** Sets the music to play now, by asset id, crossfading from the last. Undefined fades it out. */
export function playMusic(id: string | undefined): void {
  wantedMusic = id;
  syncMusic();
}

/** Plays a track while the calling component is on screen. */
export function useMusic(id: string | undefined): void {
  useEffect(() => { playMusic(id); }, [id]);
}

/** Plays a voice line by asset id, cutting off the last one. Does nothing for a line with no voice file. */
export function playVoice(id: string | undefined): void {
  stopVoice();
  const url = assetUrl('voice', id);
  if (!audio || !url) { return; }
  const element = new Audio(url);
  audio.ctx.createMediaElementSource(element).connect(audio.voice);
  element.play().catch(() => undefined);
  voiceElement = element;
}

export function stopVoice(): void {
  voiceElement?.pause();
  voiceElement = undefined;
}

/** A short tone with a quick attack and a fade. */
function tone(frequency: number, start: number, length: number, volume: number, type: OscillatorType = 'sine'): void {
  if (!audio || audio.ctx.state !== 'running') { return; }
  const {ctx} = audio;
  const at = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(audio.sfx);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** The synthesized sound effects. A story's `# sfx: name` plays one by name. */
export const SOUNDS = {
  /** A menu button. */
  click: () => tone(660, 0, 0.06, 0.15, 'triangle'),
  /** Saving, or picking a choice. */
  confirm: () => { tone(523, 0, 0.12, 0.18); tone(784, 0.07, 0.18, 0.15); },
  /** A soft bell, for the story. */
  chime: () => { tone(1046, 0, 0.6, 0.12); tone(1568, 0.02, 0.5, 0.06); },
} as const;

export type SoundName = keyof typeof SOUNDS;

export function playSound(name: string): void {
  if (Object.hasOwn(SOUNDS, name)) { SOUNDS[name as SoundName](); }
}

export const clickSound = SOUNDS.click;
