import React from 'react';
import {Composition} from 'remotion';
import {SkydoAd, AD_DURATION_IN_FRAMES, AD_FPS} from './SkydoAd';

export const Root: React.FC = () => {
  return (
    <Composition
      id="SkydoAd"
      component={SkydoAd}
      durationInFrames={AD_DURATION_IN_FRAMES}
      fps={AD_FPS}
      width={1080}
      height={1920}
    />
  );
};
