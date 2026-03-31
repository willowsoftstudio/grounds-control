import { Composition } from 'remotion';
import { SpillnadoVideo } from './SpillnadoVideo';

export const RemotionRoot = () => {
  const fps = 30;
  const splash = fps * 3;
  const gossip = fps * 4 * 10;

  return (
      <Composition
          id="Spillnado"
          component={SpillnadoVideo}
          durationInFrames={splash + gossip + splash}
          fps={fps}
          width={1920}
          height={1080}
      />
  );
};
