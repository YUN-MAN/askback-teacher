import React from 'react';
import {CalculateMetadataFunction, Composition, staticFile} from 'remotion';
import {Timing} from './kit/timing';
import {LESSONS} from './lessons';

type Props = {timing: Timing | null};

// Duration comes from the voice-over: timing.json is written by pipeline/tts.py.
const metadataFor =
  (id: string): CalculateMetadataFunction<Props> =>
  async () => {
    const timing: Timing = await (await fetch(staticFile(`${id}/timing.json`))).json();
    return {durationInFrames: timing.total_frames, fps: timing.fps, props: {timing}};
  };

export const RemotionRoot: React.FC = () => (
  <>
    {Object.entries(LESSONS).map(([id, Lesson]) => (
      <Composition
        key={id}
        id={id}
        component={({timing}: Props) => (timing ? <Lesson timing={timing} /> : null)}
        width={1280}
        height={720}
        fps={30}
        durationInFrames={300}
        defaultProps={{timing: null}}
        calculateMetadata={metadataFor(id)}
      />
    ))}
  </>
);
