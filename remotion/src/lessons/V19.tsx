// V19 十二年級物理｜冷次定律：感應磁場一定與磁鐵磁場相反嗎？  Style: 插畫動態圖卡 (lined notebook paper, flat illustrations).
// ELI5 idea: flux = "how many field arrows go through the coil". The coil (with a face) hates CHANGE:
// more arrows → it makes opposite arrows; fewer arrows → it makes same-direction arrows. 增反減同.
import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {FadeIn, Pop} from '../kit/draw';
import {Bubble} from '../kit/characters';
import {LessonFrame} from '../kit/frame';
import {Timing, useAt, useProgress} from '../kit/timing';

const INK = '#374151';
const N_RED = '#d9534f';
const S_BLUE = '#5fa8d3';
const GOLD = '#c99a2e';
const PURPLE = '#7c3aed';
const MORE = '#c2410c';
const LESS = '#0369a1';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const paper: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(90deg, transparent 38px, rgba(239,128,128,0.55) 38px, rgba(239,128,128,0.55) 40px, transparent 40px),' +
    'repeating-linear-gradient(180deg, transparent 0 35px, rgba(150,170,195,0.28) 35px 36px)',
};

const CX = 430, CY = 340; // coil centre
const ROWS = [210, 262, 314, 366, 418, 470];
const ORDER = [2, 3, 1, 4, 0, 5]; // which rows light up first as the count grows

/** How many black field arrows pass through the coil right now (2 → 6 → 2). */
const useCount = () => {
  const at = useAt();
  const f = useCurrentFrame();
  const up = interpolate(f, [at('count', 0.45), at('count', 0.9)], [2, 6], clamp);
  const down = interpolate(f, [at('leave', 0.15), at('leave', 0.8)], [0, 4], clamp);
  return Math.round(up - down);
};

const useMagnetX = () => {
  const at = useAt();
  const f = useCurrentFrame();
  const near = interpolate(f, [at('count', 0.4), at('count', 0.9)], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
  const away = interpolate(f, [at('leave', 0.1), at('leave', 0.8)], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
  return 960 - 260 * near + 260 * away;
};

const Head: React.FC<{y: number; x1: number; x2: number; color: string; w: number; dir: 1 | -1}> = ({y, x1, x2, color, w, dir}) => {
  const tip = dir > 0 ? x2 : x1;
  return (
    <>
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <path d={`M ${tip - dir * 18} ${y - 12} L ${tip} ${y} L ${tip - dir * 18} ${y + 12}`} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
};

/** Purple induced arrows: ← while flux grows, → while flux shrinks. */
const Induced: React.FC<{from: number; until: number; dir: 1 | -1}> = ({from, until, dir}) => {
  const f = useCurrentFrame();
  if (f < from || f > until + 10) return null;
  const out = interpolate(f, [until, until + 10], [1, 0], clamp);
  return (
    <g opacity={out}>
      {[236, 288, 392, 444].map((y, i) => {
        const p = interpolate(f, [from + i * 5, from + i * 5 + 10], [0, 1], clamp);
        if (p <= 0) return null;
        const len = 230 * p;
        return <Head key={y} y={y} x1={dir > 0 ? 315 : 545 - len} x2={dir > 0 ? 315 + len : 545} color={PURPLE} w={8} dir={dir} />;
      })}
    </g>
  );
};

/** A coil with a face: frowns while the arrows change, smiles once the rule is clear. */
const CoilFace: React.FC = () => {
  const at = useAt();
  const f = useCurrentFrame();
  const changing = (f > at('count', 0.45) && f < at('opp', 0.3)) || (f > at('leave', 0.15) && f < at('same', 0.3));
  const happy = f > at('rule');
  const mouth = happy ? 'M -14 6 Q 0 18 14 6' : changing ? 'M -14 14 Q 0 2 14 14' : 'M -12 10 L 12 10';
  return (
    <g transform={`translate(${CX} ${CY - 210})`}>
      <circle r={34} fill="#fff7d6" stroke={GOLD} strokeWidth={5} />
      <circle cx={-12} cy={-6} r={5} fill={INK} />
      <circle cx={12} cy={-6} r={5} fill={INK} />
      {changing && <path d="M -20 -18 L -6 -13 M 20 -18 L 6 -13" stroke={INK} strokeWidth={3} strokeLinecap="round" />}
      <path d={mouth} stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />
    </g>
  );
};

const Stage: React.FC = () => {
  const at = useAt();
  const f = useCurrentFrame();
  const n = useCount();
  const mx = useMagnetX();
  const visible = new Set(ORDER.slice(0, n));
  const loops = [-22, 0, 22];
  return (
    <svg width={1280} height={720} style={{position: 'absolute', left: 0, top: 0}}>
      {/* back half of the coil */}
      {loops.map((dx) => <path key={dx} d={`M ${CX + dx} ${CY - 175} A 62 175 0 0 0 ${CX + dx} ${CY + 175}`} stroke="#a37a1f" strokeWidth={9} fill="none" opacity={0.65} />)}
      {/* field arrows of the magnet: point right, into the S pole */}
      {ROWS.map((y, i) => visible.has(i) && <Head key={y} y={y} x1={230} x2={mx - 18} color={INK} w={5} dir={1} />)}
      <Induced from={at('opp', 0.3)} until={at('leave', 0.05)} dir={-1} />
      <Induced from={at('same', 0.3)} until={at('rule', 0.05)} dir={1} />
      {/* front half of the coil */}
      {loops.map((dx) => <path key={dx} d={`M ${CX + dx} ${CY - 175} A 62 175 0 0 1 ${CX + dx} ${CY + 175}`} stroke={GOLD} strokeWidth={9} fill="none" />)}
      <CoilFace />
      {/* bar magnet, S facing the coil */}
      <g transform={`translate(${mx} ${CY - 34})`}>
        <rect width={130} height={68} rx={8} fill={S_BLUE} />
        <rect x={130} width={130} height={68} rx={8} fill={N_RED} />
        <text x={65} y={48} textAnchor="middle" fontSize={40} fontWeight={800} fill="#fff">S</text>
        <text x={195} y={48} textAnchor="middle" fontSize={40} fontWeight={800} fill="#fff">N</text>
      </g>
      {/* motion hint under the magnet */}
      {f > at('count', 0.35) && f < at('count', 0.95) && <Head y={CY + 70} x1={mx + 40} x2={mx + 200} color={INK} w={4} dir={-1} />}
      {f > at('leave', 0.05) && f < at('leave', 0.85) && <Head y={CY + 70} x1={mx + 40} x2={mx + 200} color={INK} w={4} dir={1} />}
    </svg>
  );
};

/** Big "how many arrows" counter with a 變多/變少 tag. */
const Counter: React.FC = () => {
  const at = useAt();
  const f = useCurrentFrame();
  const n = useCount();
  const show = useProgress(at('count', 0.05), 10);
  const more = f > at('count', 0.45) && f < at('leave', 0.1);
  const less = f > at('leave', 0.15) && f < at('rule');
  return (
    <div style={{position: 'absolute', left: 660, top: 96, opacity: show, display: 'flex', alignItems: 'center', gap: 16}}>
      <div style={{fontSize: 28, fontWeight: 700, color: INK, lineHeight: 1.3}}>穿過線圈的<br />箭頭（磁通量）</div>
      <div style={{fontSize: 76, fontWeight: 900, color: INK, width: 70, textAlign: 'center', fontVariantNumeric: 'tabular-nums'}}>{n}</div>
      {more && <div style={{fontSize: 34, fontWeight: 800, color: '#fff', background: MORE, padding: '4px 14px', borderRadius: 12}}>變多 ↑</div>}
      {less && <div style={{fontSize: 34, fontWeight: 800, color: '#fff', background: LESS, padding: '4px 14px', borderRadius: 12}}>變少 ↓</div>}
    </div>
  );
};

const Verdict: React.FC<{from: number; until: number; children: React.ReactNode}> = ({from, until, children}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [from, from + 8, until, until + 8], [0, 1, 1, 0], clamp);
  if (o <= 0) return null;
  return <div style={{position: 'absolute', left: 660, top: 450, opacity: o, fontSize: 36, fontWeight: 800, color: INK, lineHeight: 1.5}}>{children}</div>;
};

const RuleCard: React.FC = () => {
  const at = useAt();
  const p = useProgress(at('rule', 0), 14);
  if (p <= 0) return null;
  const row = (tag: string, tagColor: string, purpleDir: 1 | -1, word: string, wordColor: string) => (
    <div style={{display: 'flex', alignItems: 'center', gap: 22, fontSize: 40, fontWeight: 800, color: INK}}>
      <span style={{background: tagColor, color: '#fff', padding: '2px 16px', borderRadius: 12, minWidth: 150, textAlign: 'center'}}>{tag}</span>
      <svg width={170} height={60}>
        <Head y={18} x1={10} x2={160} color={INK} w={5} dir={1} />
        <Head y={44} x1={10} x2={160} color={PURPLE} w={7} dir={purpleDir} />
      </svg>
      <span style={{color: wordColor}}>{word}</span>
    </div>
  );
  return (
    <div style={{position: 'absolute', inset: 0, background: `rgba(243,241,234,${0.9 * p})`}}>
      <div style={{position: 'absolute', left: 230, top: 100, width: 820, opacity: p, transform: `scale(${0.92 + 0.08 * p})`,
        background: '#fff', borderRadius: 24, boxShadow: '0 12px 40px rgba(0,0,0,0.15)', padding: '28px 44px', display: 'grid', gap: 22}}>
        <div style={{fontSize: 76, fontWeight: 900, color: N_RED, textAlign: 'center', letterSpacing: 14}}>增反減同</div>
        <FadeIn at={at('rule', 0.15)} style={{position: 'relative'}}>{row('變多 ↑', MORE, -1, '反向', N_RED)}</FadeIn>
        <FadeIn at={at('rule', 0.45)} style={{position: 'relative'}}>{row('變少 ↓', LESS, 1, '同向', '#0f766e')}</FadeIn>
        <div style={{fontSize: 22, color: '#6b7280', display: 'flex', gap: 24}}>
          <span>黑箭頭＝磁鐵的磁場</span><span style={{color: PURPLE}}>紫箭頭＝感應磁場</span>
        </div>
      </div>
    </div>
  );
};

const Scene: React.FC = () => {
  const at = useAt();
  return (
    <>
      <div style={{position: 'absolute', left: 64, top: 26, fontSize: 30, fontWeight: 700, color: INK}}>
        冷次定律｜<span style={{color: '#0e7490'}}>感應磁場一定和磁鐵相反嗎？</span>
      </div>
      <Stage />
      <Counter />
      <Verdict from={at('hook', 0.3)} until={at('count', 0.3)}>
        <div style={{fontSize: 52, fontWeight: 900, color: N_RED, transform: 'rotate(-3deg) translateY(-210px)'}}>線圈討厭「改變」！</div>
      </Verdict>
      <Bubble at={at('opp', 0.1)} until={at('leave')} x={40} y={80} w={350} tail="right">變多了！擋回去！</Bubble>
      <Bubble at={at('same', 0.1)} until={at('rule')} x={40} y={80} w={350} tail="right">變少了！補回來！</Bubble>
      <Verdict from={at('opp', 0.55)} until={at('leave', 0.05)}>
        紫箭頭 <span style={{color: PURPLE}}>←</span>　黑箭頭 →<br />感應磁場 <span style={{color: N_RED}}>反向</span>（推開磁鐵）
      </Verdict>
      <Verdict from={at('same', 0.55)} until={at('rule', 0.05)}>
        紫箭頭 <span style={{color: PURPLE}}>→</span>　黑箭頭 →<br />感應磁場 <span style={{color: '#0f766e'}}>同向</span>（拉住磁鐵）
      </Verdict>
      <RuleCard />
      <Pop at={at('back', 0.3)} style={{left: 450, top: 560}}>
        <div style={{fontSize: 32, fontWeight: 800, color: '#fff', background: '#0e7490', padding: '8px 26px', borderRadius: 40}}>回到影片，繼續看原理 →</div>
      </Pop>
    </>
  );
};

export const V19: React.FC<{timing: Timing}> = ({timing}) => (
  <LessonFrame timing={timing} lesson="V19" background="#f3f1ea">
    <div style={{position: 'absolute', inset: 0, ...paper}} />
    <Scene />
  </LessonFrame>
);
