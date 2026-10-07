import React, {createContext, useContext} from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';

export type Beat = {id: string; speaker: string; text: string; file: string; start: number; frames: number};
export type Timing = {case_id: string; fps: number; total_frames: number; beats: Beat[]};

const TimingCtx = createContext<Timing | null>(null);
export const TimingProvider: React.FC<{timing: Timing; children: React.ReactNode}> = ({timing, children}) => (
  <TimingCtx.Provider value={timing}>{children}</TimingCtx.Provider>
);

export const useTiming = (): Timing => {
  const t = useContext(TimingCtx);
  if (!t) throw new Error('useTiming outside TimingProvider');
  return t;
};

/** Start frame + length of a narration beat. Visuals key off these, never off hard-coded seconds. */
export const useBeat = (id: string): Beat => {
  const b = useTiming().beats.find((x) => x.id === id);
  if (!b) throw new Error(`no beat "${id}" in timing.json`);
  return b;
};

/**
 * Absolute frame for "beat id, plus a fraction of the way through it".
 * at('rule', 0.5) = halfway through the narration of beat "rule".
 */
export const useAt = () => {
  const {beats} = useTiming();
  return (id: string, frac = 0, offsetFrames = 0) => {
    const b = beats.find((x) => x.id === id);
    if (!b) throw new Error(`no beat "${id}"`);
    return Math.round(b.start + b.frames * frac + offsetFrames);
  };
};

/** 0→1 progress between two absolute frames, eased. */
export const useProgress = (from: number, dur: number, ease = Easing.inOut(Easing.cubic)) => {
  const f = useCurrentFrame();
  return interpolate(f, [from, from + Math.max(1, dur)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });
};

/** True while the current frame is inside [from, until). */
export const useVisible = (from: number, until = Infinity) => {
  const f = useCurrentFrame();
  return f >= from && f < until;
};
