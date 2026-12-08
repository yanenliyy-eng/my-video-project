import { Composition } from 'remotion';
import { MyComposition } from './Composition';

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="MyReelVideo"
        component={MyComposition}
        durationInFrames={510}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          photos: [
            '1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg', '6.jpg', '7.jpg',
            '8.jpg', '9.jpg', '10.jpg', '11.jpg', '12.jpg', '13.jpg', '14.jpg'
          ]
        }}
      />
    </>
  );
};