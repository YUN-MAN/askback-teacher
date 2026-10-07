// V01 國小中年級自然｜螞蟻只有兩段？蜘蛛為什麼不算昆蟲？  Style: 動畫角色劇 (pastel scenes, cat + frog dialogue).
// ELI5 idea: pull the ant apart into its 3 pieces, light each one up, count the 6 legs on the middle piece,
// snap it back together (the thin waist is why it "looks like two"). Then the spider: only 2 pieces, 8 legs.
import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cross, FadeIn, Pop, Tick} from '../kit/draw';
import {Bubble, Cat, Frog} from '../kit/characters';
import {LessonFrame} from '../kit/frame';
import {Timing, useAt, useProgress} from '../kit/timing';

const INK = '#3f3a36';
const RED = '#e5484d';
const HEAD = '#2563eb';
const CHEST = '#ea580c';
const BELLY = '#16a34a';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Crossfading scene window [from, to); optional magnifier zoom-in on entry. */
const Scene: React.FC<{from: number; to: number; bg: string; zoom?: boolean; children: React.ReactNode}> = ({from, to, bg, zoom, children}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [from - 8, from + 6, to - 4, to + 8], [0, 1, 1, 0], clamp);
  if (o <= 0) return null;
  const s = zoom ? interpolate(f, [from - 8, from + 14], [0.35, 1], {...clamp, easing: Easing.out(Easing.back(1.4))}) : 1;
  const r = zoom ? interpolate(f, [from - 8, from + 14], [8, 100], clamp) : 100;
  return (
    <div style={{position: 'absolute', inset: 0, background: bg, opacity: o, transform: `scale(${s})`,
      clipPath: zoom ? `circle(${r}% at 50% 50%)` : undefined}}>
      {children}
    </div>
  );
};

/** Number badge + word, drawn inside SVG so it travels with its body part. */
const Badge: React.FC<{x: number; y: number; n: string; word: string; color: string; at: number}> = ({x, y, n, word, color, at}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (f < at) return null;
  const s = spring({frame: f - at, fps, config: {damping: 10, stiffness: 170}});
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={24} fill={color} />
      <text y={9} textAnchor="middle" fontSize={28} fontWeight={900} fill="#fff">{n}</text>
      <text x={34} y={10} fontSize={30} fontWeight={900} fill={color} stroke="#fff" strokeWidth={6} paintOrder="stroke">{word}</text>
    </g>
  );
};

/** Side view of an ant that can be pulled apart into head / thorax / abdomen. */
const Ant: React.FC = () => {
  const at = useAt();
  const f = useCurrentFrame();
  const apart = interpolate(f, [at('plan', 0.55), at('plan', 0.9)], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.6))})
    - interpolate(f, [at('count3', 0.0), at('count3', 0.25)], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const dx = 60 * apart;
  const focus = f >= at('count3') ? null : f >= at('belly') ? 'belly' : f >= at('chest') ? 'chest' : f >= at('head') ? 'head' : null;
  const dim = (part: string) => (focus && focus !== part ? 0.3 : 1);
  const chestOn = f >= at('chest', 0.05) && f < at('count3');
  const leg = chestOn ? CHEST : '#3b2a20';
  const wig = (i: number) => Math.sin(f / 3 + i * 1.7) * 5;
  const near: number[][] = [[250, 180, 200, 250, 160, 310], [310, 186, 300, 250, 280, 315], [370, 180, 420, 245, 470, 310]];
  const far: number[][] = [[262, 174, 232, 238, 205, 298], [322, 178, 338, 242, 344, 302], [358, 175, 402, 232, 448, 292]];
  const legNo = [[160, 345], [280, 350], [478, 345], [196, 272], [350, 278], [426, 265]];
  const legAt = (i: number) => at('chest', 0.42) + i * Math.round((at('chest', 0.85) - at('chest', 0.42)) / 6);
  const waist = useProgress(at('belly', 0.45), 8);
  const pulse = (k: number) => {
    const t = at('count3', 0.15) + k * 12;
    return f >= t ? 1 + 0.25 * Math.max(0, 1 - (f - t) / 10) : 1;
  };
  return (
    <svg viewBox="-60 -40 820 400" width={1025} height={500} style={{overflow: 'visible'}}>
      {/* abdomen + waist */}
      <g transform={`translate(${dx} 0)`} opacity={dim('belly')}>
        <g transform={`translate(560 150) scale(${pulse(2)}) translate(-560 -150)`}>
          <ellipse cx={560} cy={150} rx={120} ry={85} fill={focus === 'belly' ? '#166534' : '#4a3426'} />
          <ellipse cx={530} cy={115} rx={50} ry={22} fill="#7b5a44" opacity={0.6} />
        </g>
        <ellipse cx={425} cy={158} rx={16} ry={22} fill="#4a3426" />
        {f >= at('belly', 0.45) && f < at('spider') && (
          <circle cx={425} cy={158} r={waist * 40} fill="none" stroke={RED} strokeWidth={5} strokeDasharray="10 7" />
        )}
        <Badge x={545} y={30} n="3" word="腹" color={BELLY} at={at('belly', 0.05)} />
      </g>
      {/* thorax with all six legs */}
      <g opacity={dim('chest')}>
        {far.map(([a, b, c, d, e, g], i) => <path key={i} d={`M${a} ${b} L${c + wig(i)} ${d} L${e + wig(i) * 1.6} ${g}`} stroke={leg} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.6} />)}
        <g transform={`translate(310 150) scale(${pulse(1)}) translate(-310 -150)`}>
          <ellipse cx={310} cy={150} rx={95} ry={40} fill={chestOn ? '#c2410c' : '#4a3426'} />
        </g>
        {near.map(([a, b, c, d, e, g], i) => <path key={i} d={`M${a} ${b} L${c - wig(i + 3)} ${d} L${e - wig(i + 3) * 1.6} ${g}`} stroke={leg} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        {chestOn && legNo.map(([x, y], i) => f >= legAt(i) && (
          <g key={i}>
            <circle cx={x} cy={y} r={17} fill="#facc15" stroke="#3b2a20" strokeWidth={3} />
            <text x={x} y={y + 8} textAnchor="middle" fontSize={22} fontWeight={900} fill="#3b2a20">{i + 1}</text>
          </g>
        ))}
        <Badge x={275} y={75} n="2" word="胸" color={CHEST} at={at('chest', 0.05)} />
      </g>
      {/* head */}
      <g transform={`translate(${-dx} 0)`} opacity={dim('head')}>
        <path d="M140 100 Q120 50 110 30 Q85 28 58 42" stroke="#3b2a20" strokeWidth={6} fill="none" strokeLinecap="round" />
        <path d="M160 98 Q150 48 140 26 Q120 20 95 26" stroke="#3b2a20" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.6} />
        <g transform={`translate(150 150) scale(${pulse(0)}) translate(-150 -150)`}>
          <circle cx={150} cy={150} r={55} fill={focus === 'head' ? '#1e40af' : '#4a3426'} />
          <ellipse cx={128} cy={138} rx={14} ry={11} fill="#111" />
          <circle cx={124} cy={134} r={4} fill="#fff" />
          <path d="M98 172 L80 186 L100 184" stroke="#3b2a20" strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
        <Badge x={130} y={-10} n="1" word="頭" color={HEAD} at={at('head', 0.05)} />
        {f >= at('head', 0.4) && f < at('chest') && (
          <>
            <text x={30} y={18} fontSize={24} fontWeight={800} fill={HEAD}>觸角</text>
            <text x={60} y={250} fontSize={24} fontWeight={800} fill={HEAD}>眼睛</text>
            <line x1={92} y1={238} x2={122} y2={150} stroke={HEAD} strokeWidth={3} />
          </>
        )}
      </g>
    </svg>
  );
};

/** Top view of a spider: cephalothorax + abdomen pulled slightly apart, eight legs all on the front part. */
const Spider: React.FC = () => {
  const at = useAt();
  const f = useCurrentFrame();
  const apart = interpolate(f, [at('spider', 0.3), at('spider', 0.55)], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.6))});
  const dx = 28 * apart;
  const up = [[272, 165, 215, 80, 135, 52], [292, 156, 268, 66, 222, 16], [316, 154, 350, 66, 392, 26], [340, 162, 402, 96, 470, 70]];
  const legs = [...up, ...up.map(([a, b, c, d, e, g]) => [a, 420 - b, c, 420 - d, e, 420 - g])];
  const order = [0, 1, 2, 3, 7, 6, 5, 4];
  const countAt = (i: number) => at('legs', 0.08) + order.indexOf(i) * Math.round((at('legs', 0.45) - at('legs', 0.08)) / 8);
  const wig = (i: number) => Math.sin(f / 3 + i) * 4;
  return (
    <svg viewBox="0 -20 640 460" width={820} height={590}>
      <g transform={`translate(${-dx} 0)`}>
        {legs.map(([a, b, c, d, e, g], i) => <path key={i} d={`M${a} ${b} L${c + wig(i)} ${d} L${e + wig(i) * 1.5} ${g}`} stroke="#262626" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        <ellipse cx={300} cy={210} rx={82} ry={66} fill="#262626" />
        {[[232, 196], [232, 224], [244, 184], [244, 236]].map(([cx, cy]) => <circle key={cy} cx={cx} cy={cy} r={6} fill="#fef3c7" />)}
        <text x={308} y={222} textAnchor="middle" fontSize={32} fontWeight={800} fill="#fff">頭胸部</text>
        {legs.map(([, , , , e, g], i) => f >= countAt(i) && (
          <g key={i}>
            <circle cx={e + wig(i) * 1.5} cy={g} r={20} fill="#facc15" stroke="#262626" strokeWidth={3} />
            <text x={e + wig(i) * 1.5} y={g + 9} textAnchor="middle" fontSize={24} fontWeight={800} fill="#262626">{order.indexOf(i) + 1}</text>
          </g>
        ))}
        <Badge x={182} y={210} n="1" word="" color={HEAD} at={at('spider', 0.3)} />
      </g>
      <g transform={`translate(${dx} 0)`}>
        <ellipse cx={480} cy={210} rx={115} ry={95} fill="#8b1e3f" />
        <text x={485} y={222} textAnchor="middle" fontSize={38} fontWeight={800} fill="#fff">腹部</text>
        <Badge x={585} y={318} n="2" word="" color={BELLY} at={at('spider', 0.6)} />
      </g>
    </svg>
  );
};

const Tag: React.FC<{at: number; x: number; y: number; color?: string; children: React.ReactNode; size?: number}> = ({at, x, y, color = INK, children, size = 40}) => (
  <Pop at={at} style={{left: x, top: y}}>
    <div style={{fontSize: size, fontWeight: 900, color, background: 'rgba(255,255,255,0.9)', padding: '4px 18px', borderRadius: 14, border: `4px solid ${color}`}}>{children}</div>
  </Pop>
);

/** Render children only before frame t. */
const Until: React.FC<{t: number; children: React.ReactNode}> = ({t, children}) => (useCurrentFrame() < t ? <>{children}</> : null);

const Scenes: React.FC = () => {
  const at = useAt();
  const dots = 'radial-gradient(circle, rgba(255,255,255,0.7) 5px, transparent 6px) 0 0/44px 44px, #fde9c9';
  return (
    <>
      {/* 1. the question */}
      <Scene from={0} to={at('plan', 0.5)} bg="radial-gradient(circle at 30% 60%, #b9b4ec 0 220px, #d9d6f5 221px)">
        <Cat x={170} y={330} scale={1.15} speaker="cat" />
        <Frog x={880} y={330} scale={1.15} speaker="frog" enterAt={at('ask', 0.3)} />
        <Bubble at={at('ask', 0.05)} until={at('plan', 0.02)} x={110} y={90} w={640}>螞蟻只有兩段？<br />蜘蛛為什麼不是昆蟲？</Bubble>
        <Bubble at={at('plan', 0.05)} x={640} y={110} w={500} tail="right">用放大鏡，<br />把螞蟻<span style={{color: RED}}>拆開來看</span>！</Bubble>
      </Scene>

      {/* 2. the ant, pulled apart */}
      <Scene from={at('plan', 0.5)} to={at('spider')} bg={dots} zoom>
        <div style={{position: 'absolute', left: 150, top: 70}}><Ant /></div>
        <Until t={at('count3', 0.4)}><Tag at={at('belly', 0.5)} x={720} y={505} color={RED} size={30}>細細的腰</Tag></Until>
        <Pop at={at('count3', 0.55)} style={{left: 760, top: 520}}>
          <div style={{fontSize: 50, fontWeight: 900, color: '#fff', background: RED, padding: '6px 24px', borderRadius: 16, transform: 'rotate(-5deg)'}}>螞蟻有三段！</div>
        </Pop>
        <Cat x={0} y={460} scale={0.6} speaker="cat" />
        <Frog x={1060} y={460} scale={0.6} speaker="frog" />
      </Scene>

      {/* 3. the spider */}
      <Scene from={at('spider')} to={at('rule')} bg="radial-gradient(circle at 50% 45%, #fbf7c8 0 300px, #eef2b5 301px)">
        <div style={{position: 'absolute', left: 230, top: 30}}><Spider /></div>
        <Tag at={at('spider', 0.7)} x={60} y={120} color="#7c2d12">只有 2 段</Tag>
        <Tag at={at('legs', 0.5)} x={60} y={210} color="#7c2d12">8 隻腳</Tag>
        <Pop at={at('legs', 0.75)} style={{left: 940, top: 90}}>
          <div style={{fontSize: 46, fontWeight: 900, color: '#fff', background: RED, padding: '6px 22px', borderRadius: 16, transform: 'rotate(5deg)'}}>不是昆蟲</div>
        </Pop>
        <Frog x={1050} y={340} scale={0.6} speaker="frog" />
      </Scene>

      {/* 4. rule card (quiz-card look) + back to the video */}
      <Scene from={at('rule')} to={1e9} bg="#cfd3dc">
        <div style={{position: 'absolute', left: 90, top: 70, width: 1100, height: 450, borderRadius: 34, background: '#fffaf3',
          border: '10px solid #f2a6a0', boxShadow: 'inset 0 0 0 8px #9fd6ea'}}>
          <div style={{position: 'absolute', left: 60, top: 36, fontSize: 50, fontWeight: 900, color: '#2f7d6d'}}>昆蟲鑑定法</div>
          <FadeIn at={at('rule', 0.1)} style={{left: 120, top: 140}}>
            <div style={{fontSize: 52, fontWeight: 900, color: INK}}>數身體：<span style={{color: HEAD}}>頭</span>＋<span style={{color: CHEST}}>胸</span>＋<span style={{color: BELLY}}>腹</span>＝3 段</div>
          </FadeIn>
          <FadeIn at={at('rule', 0.6)} style={{left: 120, top: 240}}>
            <div style={{fontSize: 42, fontWeight: 700, color: '#6b7280', textDecoration: 'line-through', textDecorationColor: RED, textDecorationThickness: 4}}>看大小、看會不會爬</div>
          </FadeIn>
          <div style={{position: 'absolute', left: 0, top: 0}}>
            <Tick at={at('rule', 0.15)} x={72} y={176} />
            <Cross at={at('rule', 0.65)} x={72} y={268} size={22} />
          </div>
          <FadeIn at={at('rule', 0.8)} style={{left: 120, top: 335}}>
            <div style={{fontSize: 36, color: INK, fontWeight: 700}}>螞蟻 3 段 <b style={{color: BELLY}}>✓ 昆蟲</b>　　蜘蛛 2 段 <b style={{color: RED}}>✗ 不是</b></div>
          </FadeIn>
        </div>
        <Cat x={60} y={440} scale={0.7} speaker="cat" enterAt={at('back', 0)} />
        <Frog x={1010} y={440} scale={0.7} speaker="frog" enterAt={at('back', 0.1)} />
        <Pop at={at('back', 0.5)} style={{left: 760, top: 455}}>
          <div style={{fontSize: 32, fontWeight: 800, color: '#fff', background: '#2f7d6d', padding: '8px 24px', borderRadius: 40}}>回到影片 →</div>
        </Pop>
      </Scene>
    </>
  );
};

export const V01: React.FC<{timing: Timing}> = ({timing}) => (
  <LessonFrame timing={timing} lesson="V01" background="#d9d6f5">
    <Scenes />
  </LessonFrame>
);
