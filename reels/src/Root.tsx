import { Composition } from 'remotion';
import { Reel } from './Reel';
import { FPS, W, H, DURATION } from './config';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="TejReel"
      component={Reel}
      durationInFrames={DURATION}
      fps={FPS}
      width={W}
      height={H}
    />
  );
};
