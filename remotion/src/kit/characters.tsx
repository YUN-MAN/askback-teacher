// Reusable cartoon cast for 動畫角色劇 lessons. Characters are original drawings (not the source
// channel's mascots) in a similar soft, rounded style. They bob and flap their mouths while their
// speaker's beat is playing, so dialogue reads without any lip-sync model.
import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {useTiming} from './timing';

/** Is `speaker` talking right now? Returns 0..1 mouth openness (flaps ~6 times/s). */
export const useTalking = (speaker: string) => {
  const f = useCurrentFrame();
  const b = useTiming().beats.find((x) => f >= x.start && f < x.start + x.frames - 10);
  if (!b || b.speaker !== speaker) return 0;
  return 0.5 + 0.5 * Math.sin(((f - b.start) / 30) * Math.PI * 2 * 3.2);
};

type CharProps = {x: number; y: number; scale?: number; speaker: string; flip?: boolean; enterAt?: number};

const Body: React.FC<CharProps & {children: (mouth: number) => React.ReactNode}> = ({x, y, scale = 1, speaker, flip, enterAt = 0, children}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const mouth = useTalking(speaker);
  const bob = mouth > 0 ? Math.sin(f / 4) * 4 : Math.sin(f / 18) * 2;
  const s = f < enterAt ? 0 : spring({frame: f - enterAt, fps, config: {damping: 12}});
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translateY(${bob + (1 - s) * 60}px) scale(${scale * (flip ? -1 : 1)}, ${scale})`, transformOrigin: 'bottom center', opacity: s}}>
      {children(mouth)}
    </div>
  );
};

/** Grey-white kitten detective with a magnifying glass. ~230×300 at scale 1. */
export const Cat: React.FC<CharProps> = (p) => (
  <Body {...p}>
    {(mouth) => (
      <svg width={230} height={300} viewBox="0 0 230 300">
        <path d="M 160 250 Q 215 240 205 190 Q 200 170 188 182 Q 195 228 150 232 Z" fill="#efeae2" stroke="#7a7068" strokeWidth={3} />
        <ellipse cx={110} cy={235} rx={58} ry={52} fill="#efeae2" stroke="#7a7068" strokeWidth={3} />
        <ellipse cx={86} cy={282} rx={18} ry={10} fill="#efeae2" stroke="#7a7068" strokeWidth={3} />
        <ellipse cx={134} cy={282} rx={18} ry={10} fill="#efeae2" stroke="#7a7068" strokeWidth={3} />
        <path d="M 40 70 L 50 10 L 92 50 Z" fill="#efeae2" stroke="#7a7068" strokeWidth={3} strokeLinejoin="round" />
        <path d="M 52 54 L 56 26 L 78 48 Z" fill="#f6b8c4" />
        <path d="M 180 70 L 170 10 L 128 50 Z" fill="#efeae2" stroke="#7a7068" strokeWidth={3} strokeLinejoin="round" />
        <path d="M 168 54 L 164 26 L 142 48 Z" fill="#f6b8c4" />
        <ellipse cx={110} cy={110} rx={82} ry={68} fill="#efeae2" stroke="#7a7068" strokeWidth={3} />
        <path d="M 66 108 Q 78 96 90 108" stroke="#4b4038" strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M 130 108 Q 142 96 154 108" stroke="#4b4038" strokeWidth={4} fill="none" strokeLinecap="round" />
        <ellipse cx={62} cy={132} rx={14} ry={9} fill="#f7a8b8" opacity={0.75} />
        <ellipse cx={158} cy={132} rx={14} ry={9} fill="#f7a8b8" opacity={0.75} />
        <path d="M 104 124 L 116 124 L 110 130 Z" fill="#c97b84" />
        {mouth > 0.15 ? (
          <ellipse cx={110} cy={142} rx={9} ry={4 + mouth * 7} fill="#b4535f" />
        ) : (
          <path d="M 98 136 Q 104 143 110 136 Q 116 143 122 136" stroke="#4b4038" strokeWidth={3} fill="none" strokeLinecap="round" />
        )}
        {/* magnifying glass */}
        <line x1={172} y1={226} x2={200} y2={276} stroke="#7b4a2a" strokeWidth={12} strokeLinecap="round" />
        <circle cx={160} cy={200} r={34} fill="rgba(186,230,253,0.45)" stroke="#3b8fc7" strokeWidth={9} />
        <ellipse cx={168} cy={232} rx={14} ry={11} fill="#efeae2" stroke="#7a7068" strokeWidth={3} />
      </svg>
    )}
  </Body>
);

/** Green frog with big eyes and a blue polka-dot bow. ~230×300 at scale 1. */
export const Frog: React.FC<CharProps> = (p) => (
  <Body {...p}>
    {(mouth) => (
      <svg width={230} height={300} viewBox="0 0 230 300">
        <ellipse cx={115} cy={235} rx={66} ry={56} fill="#a7d98a" stroke="#3f6b35" strokeWidth={3} />
        <ellipse cx={115} cy={245} rx={40} ry={34} fill="#e6f5d0" />
        <ellipse cx={82} cy={286} rx={22} ry={9} fill="#a7d98a" stroke="#3f6b35" strokeWidth={3} />
        <ellipse cx={148} cy={286} rx={22} ry={9} fill="#a7d98a" stroke="#3f6b35" strokeWidth={3} />
        <ellipse cx={115} cy={130} rx={92} ry={62} fill="#a7d98a" stroke="#3f6b35" strokeWidth={3} />
        <circle cx={68} cy={78} r={34} fill="#a7d98a" stroke="#3f6b35" strokeWidth={3} />
        <circle cx={162} cy={78} r={34} fill="#a7d98a" stroke="#3f6b35" strokeWidth={3} />
        <circle cx={68} cy={80} r={23} fill="#fff" />
        <circle cx={162} cy={80} r={23} fill="#fff" />
        <circle cx={72} cy={84} r={13} fill="#2d2a26" />
        <circle cx={158} cy={84} r={13} fill="#2d2a26" />
        <circle cx={77} cy={78} r={5} fill="#fff" />
        <circle cx={163} cy={78} r={5} fill="#fff" />
        <ellipse cx={52} cy={142} rx={15} ry={9} fill="#f7a8b8" opacity={0.8} />
        <ellipse cx={178} cy={142} rx={15} ry={9} fill="#f7a8b8" opacity={0.8} />
        {mouth > 0.15 ? (
          <path d={`M 88 140 Q 115 ${150 + mouth * 22} 142 140 Z`} fill="#b4535f" stroke="#3f6b35" strokeWidth={3} strokeLinejoin="round" />
        ) : (
          <path d="M 88 142 Q 115 160 142 142" stroke="#3f6b35" strokeWidth={4} fill="none" strokeLinecap="round" />
        )}
        {/* bow */}
        <path d="M 160 36 L 196 18 L 200 58 Z" fill="#8ecae6" stroke="#3a7ca5" strokeWidth={3} strokeLinejoin="round" />
        <path d="M 160 36 L 132 14 L 128 52 Z" fill="#8ecae6" stroke="#3a7ca5" strokeWidth={3} strokeLinejoin="round" />
        <circle cx={160} cy={36} r={8} fill="#3a7ca5" />
        {[[184, 32], [190, 46], [140, 28], [136, 42]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r={3} fill="#fff" />)}
      </svg>
    )}
  </Body>
);

/** Rounded speech bubble that pops in. */
export const Bubble: React.FC<{at: number; until?: number; x: number; y: number; w: number; tail?: 'left' | 'right'; children: React.ReactNode}> = ({
  at, until = Infinity, x, y, w, tail = 'left', children,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < at || f >= until + 8) return null;
  const s = spring({frame: f - at, fps, config: {damping: 12, stiffness: 180}}) * (f > until ? 1 - (f - until) / 8 : 1);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, transform: `scale(${0.6 + 0.4 * s})`, opacity: s, transformOrigin: tail === 'left' ? 'bottom left' : 'bottom right'}}>
      <div style={{background: '#fff', border: '4px solid #5b5148', borderRadius: 28, padding: '16px 24px', fontSize: 34, fontWeight: 700, color: '#3f3a36', lineHeight: 1.4}}>
        {children}
      </div>
      <svg width={40} height={30} style={{position: 'absolute', bottom: -26, [tail === 'left' ? 'left' : 'right']: 40}}>
        <path d={tail === 'left' ? 'M 2 0 L 10 28 L 32 0' : 'M 38 0 L 30 28 L 8 0'} fill="#fff" stroke="#5b5148" strokeWidth={4} strokeLinejoin="round" />
        <rect x={6} y={-6} width={28} height={8} fill="#fff" />
      </svg>
    </div>
  );
};
