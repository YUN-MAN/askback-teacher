import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Timing, TimingProvider, useTiming} from './timing';

export const FONT_SANS = '"Noto Sans TC", sans-serif';
export const FONT_HAND = '"LXGW WenKai TC", "Noto Sans TC", cursive';

const FONTS: [string, string][] = [
  ['Noto Sans TC', 'fonts/NotoSansTC.ttf'],
  ['LXGW WenKai TC', 'fonts/LXGWWenKaiTC.ttf'],
];

/** Block rendering until the Traditional-Chinese fonts are loaded, so no frame shows tofu. */
const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all(
      FONTS.map(async ([family, file]) => {
        const face = new FontFace(family, `url(${staticFile(file)})`);
        await face.load();
        document.fonts.add(face);
      }),
    ).then(() => continueRender(handle));
  }, [handle]);
};

/** Required by the assignment on every frame: AI-generated, not the original presenter. */
export const AiBadge: React.FC<{dark?: boolean}> = ({dark}) => (
  <div
    style={{
      position: 'absolute', top: 18, right: 22, zIndex: 100,
      padding: '6px 14px', borderRadius: 8, fontFamily: FONT_SANS, fontSize: 20, fontWeight: 700,
      color: dark ? '#fff' : '#1f2937',
      background: dark ? 'rgba(220,38,38,0.85)' : 'rgba(255,255,255,0.9)',
      border: dark ? '1px solid rgba(255,255,255,0.4)' : '2px solid #dc2626',
      letterSpacing: 1,
    }}
  >
    AI 生成教學示範，非原講者本人
  </div>
);

/** Burned-in captions of the current beat (helps 聽得清楚 on any speaker). */
const Captions: React.FC<{dark?: boolean}> = ({dark}) => {
  const f = useCurrentFrame();
  const {beats} = useTiming();
  const b = beats.find((x) => f >= x.start && f < x.start + x.frames);
  if (!b) return null;
  const o = interpolate(f, [b.start, b.start + 6, b.start + b.frames - 6, b.start + b.frames], [0, 1, 1, 0]);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 26, display: 'flex', justifyContent: 'center', zIndex: 90, opacity: o}}>
      <div
        style={{
          maxWidth: 1080, padding: '8px 22px', borderRadius: 10, fontFamily: FONT_SANS, fontSize: 30, lineHeight: 1.35,
          fontWeight: 500, textAlign: 'center',
          color: dark ? '#f9fafb' : '#111827', background: dark ? 'rgba(0,0,0,0.65)' : 'rgba(255,255,255,0.82)',
        }}
      >
        {b.text}
      </div>
    </div>
  );
};

const Voice: React.FC<{lesson: string}> = ({lesson}) => {
  const {beats} = useTiming();
  return (
    <>
      {beats.map((b) => (
        <Sequence key={b.id} from={b.start} durationInFrames={b.frames}>
          <Audio src={staticFile(`${lesson}/${b.file}`)} />
        </Sequence>
      ))}
    </>
  );
};

/** Wrap every lesson in this: fonts, voice track, AI badge and captions come for free. */
export const LessonFrame: React.FC<{
  timing: Timing; lesson: string; dark?: boolean; captions?: boolean; background: string; children: React.ReactNode;
}> = ({timing, lesson, dark, captions = true, background, children}) => {
  useFonts();
  return (
    <TimingProvider timing={timing}>
      <AbsoluteFill style={{background, fontFamily: FONT_SANS, overflow: 'hidden'}}>
        {children}
        <Voice lesson={lesson} />
        {captions && <Captions dark={dark} />}
        <AiBadge dark={dark} />
      </AbsoluteFill>
    </TimingProvider>
  );
};
