// V11 九年級數學｜√18＋√450 能不能寫成 √468？  Style: 電子黑板手寫 (black board, yellow-green chalk).
// ELI5 idea: √n is the SIDE of a square whose AREA is n. Two sides laid end to end (3+4=7) are longer
// than the side of the merged square (√25=5), so √a+√b ≠ √(a+b). Then: √2 is "one apple", count apples.
import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {CircleMark, Cross, FadeIn, Pop, Sqrt, Write} from '../kit/draw';
import {FONT_HAND, FONT_SANS, LessonFrame} from '../kit/frame';
import {Timing, useAt, useProgress} from '../kit/timing';

const CHALK = '#e2ee7a';
const RED = '#f87171';
const CYAN = '#5eead4';
const PINK = '#f9a8d4';
const hand: React.CSSProperties = {fontFamily: FONT_HAND, color: CHALK, fontSize: 46};
const C = 48; // one grid cell = one unit of area
const BASE = 390; // squares sit on this line

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** 9 + 16 unit cells: pop in as two squares, slide together, then fly into one 5×5 square. */
const Cells: React.FC = () => {
  const at = useAt();
  const f = useCurrentFrame();
  const slide = useProgress(at('line', 0), 12);
  const x3 = 100, x4 = 314 - 70 * slide, x5 = 760;
  const cells = [
    ...Array.from({length: 9}, (_, k) => ({x: x3 + (k % 3) * C, y: BASE - 3 * C + Math.floor(k / 3) * C, born: at('sq', 0.08) + k * 2, color: CHALK})),
    ...Array.from({length: 16}, (_, k) => ({x: x4 + (k % 4) * C, y: BASE - 4 * C + Math.floor(k / 4) * C, born: at('sq', 0.55) + k * 1.4, color: PINK})),
  ];
  return (
    <>
      {cells.map((c, k) => {
        if (f < c.born) return null;
        const t = interpolate(f, [at('big', 0.12) + k * 1.2, at('big', 0.12) + k * 1.2 + 16], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
        const tx = x5 + (k % 5) * C, ty = BASE - 5 * C + Math.floor(k / 5) * C;
        const x = c.x + (tx - c.x) * t, y = c.y + (ty - c.y) * t - Math.sin(t * Math.PI) * 80;
        const s = Math.min(1, (f - c.born) / 6);
        return (
          <div key={k} style={{position: 'absolute', left: x, top: y, width: C, height: C, transform: `scale(${s})`,
            border: `2px solid ${c.color}`, background: `${c.color}33`, borderRadius: 3}} />
        );
      })}
      <FadeIn at={at('sq', 0.12)} style={{left: x3 - 6, top: BASE - 3 * C - 64}}><div style={{...hand, fontSize: 40}}><Sqrt>9</Sqrt>＝3</div></FadeIn>
      <FadeIn at={at('sq', 0.62)} style={{left: x4 + 30, top: BASE - 4 * C - 64}}><div style={{...hand, fontSize: 40, color: PINK}}><Sqrt>16</Sqrt>＝4</div></FadeIn>
    </>
  );
};

/** A chalk measuring bar with unit ticks. */
const Bar: React.FC<{at: number; x: number; y: number; units: number; color?: string; label: string}> = ({at, x, y, units, color = CHALK, label}) => {
  const p = useProgress(at, 14);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y}}>
      <div style={{width: units * C * p, height: 10, background: color, borderRadius: 5}} />
      {Array.from({length: units + 1}, (_, i) => i * C <= units * C * p && (
        <div key={i} style={{position: 'absolute', left: i * C - 1, top: -6, width: 3, height: 22, background: color}} />
      ))}
      <div style={{...hand, fontSize: 36, color, opacity: p, marginTop: 6}}>{label}</div>
    </div>
  );
};

const PartSquares: React.FC = () => {
  const at = useAt();
  const f = useCurrentFrame();
  const fade = interpolate(f, [at('s18') - 8, at('s18') + 4], [1, 0], clamp);
  const dim = interpolate(f, [at('neq', 0), at('neq', 0.15)], [1, 0.35], clamp);
  if (fade <= 0) return null;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: fade}}>
      <div style={{position: 'absolute', inset: 0, opacity: dim}}>
        <Cells />
        <Bar at={at('line', 0.25)} x={100} y={BASE + 20} units={7} label="3 ＋ 4 ＝ 7" />
        <FadeIn at={at('big', 0.05)} style={{left: 780, top: 80}}><div style={{...hand, fontSize: 38}}>面積 9＋16＝25</div></FadeIn>
        <Bar at={at('big', 0.62)} x={760} y={BASE + 20} units={5} color={CYAN} label="√25 ＝ 5" />
      </div>
      {/* the punchline: compare the two lengths directly */}
      <Bar at={at('neq', 0.05)} x={360} y={500} units={7} label="" />
      <Bar at={at('neq', 0.12)} x={360} y={560} units={5} color={CYAN} label="" />
      <FadeIn at={at('neq', 0.05)} style={{left: 300, top: 478}}><div style={{...hand, fontSize: 40}}>7</div></FadeIn>
      <FadeIn at={at('neq', 0.12)} style={{left: 300, top: 538}}><div style={{...hand, fontSize: 40, color: CYAN}}>5</div></FadeIn>
      <Pop at={at('neq', 0.3)} style={{left: 820, top: 490}}>
        <div style={{fontFamily: FONT_HAND, fontSize: 72, color: RED}}>7 ≠ 5</div>
      </Pop>
    </div>
  );
};

/** "One pair of 3s moves out of the root" — the pair gets a box, then the answer is written. */
const Pair: React.FC<{at: number; children: React.ReactNode}> = ({at, children}) => {
  const p = useProgress(at, 10);
  return (
    <span style={{border: `3px dashed ${p > 0 ? RED : 'transparent'}`, borderRadius: 12, padding: '0 6px', boxShadow: p > 0 ? `0 0 ${16 * p}px ${RED}66` : 'none'}}>
      {children}
    </span>
  );
};

const PartSimplify: React.FC = () => {
  const at = useAt();
  const f = useCurrentFrame();
  const fade = interpolate(f, [at('apple') - 8, at('apple') + 4], [1, 0], clamp);
  if (f < at('s18') - 2 || fade <= 0) return null;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: fade}}>
      <Write at={at('s18', 0.05)} dur={at('s18', 0.42) - at('s18', 0.05)} x={90} y={170}>
        <div style={hand}><Sqrt>18</Sqrt> ＝ <Sqrt><Pair at={at('s18', 0.45)}>3×3</Pair>×2</Sqrt></div>
      </Write>
      <FadeIn at={at('s18', 0.5)} style={{left: 250, top: 128}}><div style={{fontFamily: FONT_SANS, fontSize: 24, color: RED}}>一對 3 → 搬出一個 3</div></FadeIn>
      <Write at={at('s18', 0.72)} dur={at('s18', 0.95) - at('s18', 0.72)} x={540} y={170}>
        <div style={{...hand, fontSize: 56}}>＝ <b>3<Sqrt>2</Sqrt></b></div>
      </Write>

      <Write at={at('s450', 0.05)} dur={at('s450', 0.42) - at('s450', 0.05)} x={90} y={350}>
        <div style={hand}><Sqrt>450</Sqrt> ＝ <Sqrt><Pair at={at('s450', 0.45)}>15×15</Pair>×2</Sqrt></div>
      </Write>
      <FadeIn at={at('s450', 0.5)} style={{left: 270, top: 308}}><div style={{fontFamily: FONT_SANS, fontSize: 24, color: RED}}>一對 15 → 搬出一個 15</div></FadeIn>
      <Write at={at('s450', 0.75)} dur={at('s450', 0.97) - at('s450', 0.75)} x={600} y={350}>
        <div style={{...hand, fontSize: 56}}>＝ <b>15<Sqrt>2</Sqrt></b></div>
      </Write>
    </div>
  );
};

const Apple: React.FC = () => (
  <svg width={52} height={55} viewBox="0 0 40 42">
    <path d="M20 10 C 8 2, 0 14, 3 26 C 6 38, 15 41, 20 37 C 25 41, 34 38, 37 26 C 40 14, 32 2, 20 10 Z" fill="#ef4444" />
    <path d="M20 10 Q 21 4 25 1" stroke="#7c4a1e" strokeWidth={3} fill="none" />
    <ellipse cx={27} cy={5} rx={6} ry={3} fill="#4ade80" transform="rotate(-25 27 5)" />
    <text x={20} y={30} textAnchor="middle" fontSize={13} fontWeight={700} fill="#fff" fontFamily={FONT_SANS}>√2</text>
  </svg>
);

/** 3 apples + 15 apples fly together into 18 apples. */
const Apples: React.FC = () => {
  const at = useAt();
  const f = useCurrentFrame();
  if (f < at('apple')) return null;
  const A = 58;
  const items = [
    ...Array.from({length: 3}, (_, k) => ({x: 90 + k * A, y: 260, born: at('apple', 0.25) + k * 3})),
    ...Array.from({length: 15}, (_, k) => ({x: 330 + (k % 5) * A, y: 200 + Math.floor(k / 5) * A, born: at('apple', 0.4) + k * 1.2})),
  ];
  const flyAt = at('apple', 0.62);
  return (
    <>
            <FadeIn at={at('apple', 0.02)} style={{left: 90, top: 100}}>
        <div style={{...hand, fontSize: 40}}>把 <Sqrt>2</Sqrt> 想成 1 顆蘋果</div>
      </FadeIn>
      {items.map((it, k) => {
        if (f < it.born) return null;
        const t = interpolate(f, [flyAt + k, flyAt + k + 14], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
        const tx = 830 + (k % 6) * A, ty = 200 + Math.floor(k / 6) * A;
        return (
          <div key={k} style={{position: 'absolute', left: it.x + (tx - it.x) * t, top: it.y + (ty - it.y) * t - Math.sin(t * Math.PI) * 60,
            transform: `scale(${Math.min(1, (f - it.born) / 5)})`}}>
            <Apple />
          </div>
        );
      })}
      <FadeIn at={at('apple', 0.3)} style={{left: 120, top: 400}}><div style={{...hand, fontSize: 44}}>3<Sqrt>2</Sqrt></div></FadeIn>
      <FadeIn at={at('apple', 0.35)} style={{left: 268, top: 255}}><div style={{...hand, fontSize: 56}}>＋</div></FadeIn>
      <FadeIn at={at('apple', 0.5)} style={{left: 410, top: 400}}><div style={{...hand, fontSize: 44}}>15<Sqrt>2</Sqrt></div></FadeIn>
      <FadeIn at={at('apple', 0.58)} style={{left: 680, top: 255}}><div style={{...hand, fontSize: 56}}>＝</div></FadeIn>
      <Pop at={at('apple', 0.85)} style={{left: 900, top: 390}}><div style={{...hand, fontSize: 64}}><b>18<Sqrt>2</Sqrt></b></div></Pop>
      <CircleMark at={at('back', 0.05)} cx={985} cy={432} rx={115} ry={56} color={RED} />
      <Pop at={at('back', 0.15)} style={{left: 900, top: 515}}>
        <div style={{fontFamily: FONT_SANS, fontSize: 48, fontWeight: 700, color: CYAN}}>答：(D)</div>
      </Pop>
    </>
  );
};

const Header: React.FC = () => {
  const at = useAt();
  return (
    <>
      <div style={{position: 'absolute', left: 48, top: 26, fontFamily: FONT_SANS, fontSize: 30, fontWeight: 700, color: '#facc15'}}>
        ♯ 補充：根號可以直接相加嗎？
      </div>
      <FadeIn at={at('hook', 0.1)} style={{left: 520, top: 22}}>
        <div style={{fontFamily: FONT_SANS, fontSize: 32, color: '#f8fafc'}}>
          <Sqrt>18</Sqrt> ＋ <Sqrt>450</Sqrt> ＝ <Sqrt>468</Sqrt> ？
        </div>
      </FadeIn>
      <Cross at={at('neq', 0.55)} x={846} y={44} size={26} color={RED} />
    </>
  );
};

export const V11: React.FC<{timing: Timing}> = ({timing}) => (
  <LessonFrame timing={timing} lesson="V11" dark background="#050505">
    <Header />
    <PartSquares />
    <PartSimplify />
    <Apples />
  </LessonFrame>
);
