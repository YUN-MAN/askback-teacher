import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {useProgress} from './timing';

type Pos = {x: number; y: number};

/**
 * Handwriting reveal: content is uncovered left→right like a pen writing it,
 * with a small glowing pen tip riding the edge. Use for board-style lessons.
 */
export const Write: React.FC<{
  at: number; dur?: number; x: number; y: number; pen?: string; children: React.ReactNode; style?: React.CSSProperties;
}> = ({at, dur = 30, x, y, pen = '#fde68a', children, style}) => {
  const p = useProgress(at, dur, Easing.linear);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, whiteSpace: 'nowrap', ...style}}>
      <div style={{clipPath: `inset(-20% ${100 - p * 100}% -20% -2%)`}}>{children}</div>
      {p < 1 && (
        <div
          style={{
            position: 'absolute', left: `${p * 100}%`, top: '55%', width: 10, height: 10, borderRadius: 5,
            background: pen, boxShadow: `0 0 12px 4px ${pen}`, transform: 'translate(-50%,-50%)',
          }}
        />
      )}
    </div>
  );
};

/** Fade + slight rise. */
export const FadeIn: React.FC<{at: number; dur?: number; children: React.ReactNode; style?: React.CSSProperties; rise?: number}> = ({
  at, dur = 12, children, style, rise = 16,
}) => {
  const p = useProgress(at, dur);
  if (p <= 0) return null;
  return <div style={{position: 'absolute', opacity: p, transform: `translateY(${(1 - p) * rise}px)`, ...style}}>{children}</div>;
};

/** Springy scale-in, for stickers, characters, stamps. */
export const Pop: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties; from?: number}> = ({at, children, style, from = 0.4}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < at) return null;
  const s = spring({frame: f - at, fps, config: {damping: 11, stiffness: 160}});
  return <div style={{position: 'absolute', transform: `scale(${from + (1 - from) * s})`, opacity: Math.min(1, s * 1.5), ...style}}>{children}</div>;
};

/** An SVG path that draws itself (pathLength-normalised dash animation). */
export const DrawPath: React.FC<{
  d: string; at: number; dur?: number; color?: string; width?: number; fill?: string; svg?: React.SVGProps<SVGSVGElement>; cap?: 'round' | 'butt';
}> = ({d, at, dur = 18, color = '#ef4444', width = 5, fill = 'none', svg, cap = 'round'}) => {
  const p = useProgress(at, dur, Easing.out(Easing.quad));
  if (p <= 0) return null;
  return (
    <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={1280} height={720} {...svg}>
      <path d={d} pathLength={1} stroke={color} strokeWidth={width} fill={fill} strokeLinecap={cap} strokeLinejoin="round"
        strokeDasharray={1} strokeDashoffset={1 - p} />
    </svg>
  );
};

/** Hand-drawn ellipse around a region (teacher circling something). */
export const CircleMark: React.FC<{at: number; cx: number; cy: number; rx: number; ry: number; color?: string; width?: number}> = ({
  at, cx, cy, rx, ry, color = '#f87171', width = 4,
}) => {
  const d = `M ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx * 0.98} ${cy - ry * 0.2}`;
  return <DrawPath d={d} at={at} dur={16} color={color} width={width} />;
};

/** Two-stroke ✗ over a point. */
export const Cross: React.FC<{at: number; x: number; y: number; size?: number; color?: string}> = ({at, x, y, size = 40, color = '#ef4444'}) => (
  <>
    <DrawPath d={`M ${x - size} ${y - size} L ${x + size} ${y + size}`} at={at} dur={7} color={color} width={8} />
    <DrawPath d={`M ${x + size} ${y - size} L ${x - size} ${y + size}`} at={at + 7} dur={7} color={color} width={8} />
  </>
);

/** Check mark. */
export const Tick: React.FC<{at: number; x: number; y: number; size?: number; color?: string}> = ({at, x, y, size = 36, color = '#22c55e'}) => (
  <DrawPath d={`M ${x - size} ${y} L ${x - size * 0.3} ${y + size * 0.7} L ${x + size} ${y - size * 0.8}`} at={at} dur={12} color={color} width={8} />
);

/** Straight arrow that draws itself, head appears at the end. */
export const Arrow: React.FC<{at: number; from: Pos; to: Pos; color?: string; width?: number; dur?: number; head?: number}> = ({
  at, from, to, color = '#111827', width = 6, dur = 14, head = 18,
}) => {
  const f = useCurrentFrame();
  const ang = Math.atan2(to.y - from.y, to.x - from.x);
  const h1 = {x: to.x - head * Math.cos(ang - 0.45), y: to.y - head * Math.sin(ang - 0.45)};
  const h2 = {x: to.x - head * Math.cos(ang + 0.45), y: to.y - head * Math.sin(ang + 0.45)};
  return (
    <>
      <DrawPath d={`M ${from.x} ${from.y} L ${to.x} ${to.y}`} at={at} dur={dur} color={color} width={width} />
      {f >= at + dur && <DrawPath d={`M ${h1.x} ${h1.y} L ${to.x} ${to.y} L ${h2.x} ${h2.y}`} at={at + dur} dur={4} color={color} width={width} />}
    </>
  );
};

/** Inline radical sign √‾ around children, sized to its content. */
export const Sqrt: React.FC<{children: React.ReactNode; color?: string}> = ({children, color = 'currentColor'}) => (
  <span style={{display: 'inline-flex', alignItems: 'stretch', margin: '0 0.08em'}}>
    <svg viewBox="0 0 20 40" preserveAspectRatio="none" style={{width: '0.62em', height: '1.25em', alignSelf: 'flex-end', overflow: 'visible'}}>
      <path d="M1 24 L5 21 L10 38 L19 1" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"
        vectorEffect="non-scaling-stroke" />
    </svg>
    <span style={{borderTop: `0.07em solid ${color}`, padding: '0.04em 0.1em 0 0.06em', marginTop: '0.02em'}}>{children}</span>
  </span>
);

/** Number that counts/flips between values, e.g. flux readouts. */
export const useLerp = (at: number, dur: number, a: number, b: number) => {
  const f = useCurrentFrame();
  return interpolate(f, [at, at + dur], [a, b], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
};
