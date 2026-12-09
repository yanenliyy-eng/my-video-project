
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, spring, useVideoConfig } from 'remotion';
import { useEffect, useRef } from 'react';

export type MyCompositionProps = {
  photos: string[];
};
// 独立的音频播放组件，专门用来处理 Remotion 的帧同步
const AudioPlayback = ({ 
  frame, 
  targetFrame, 
  targetFrames, 
  src, 
  volume 
}: { 
  frame: number; 
  targetFrame?: number; 
  targetFrames?: number[]; 
  src: string; 
  volume: number;
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const isHit = (targetFrame !== undefined && frame === targetFrame) || 
                  (targetFrames !== undefined && targetFrames.includes(frame));
                  
    if (isHit) {
      if (!audioRef.current) {
        audioRef.current = new Audio(staticFile(src));
      }
      audioRef.current.currentTime = 0;
      audioRef.current.volume = volume;
      audioRef.current.play().catch(err => console.log("音频播放被拦截:", err));
    }
  }, [frame, targetFrame, targetFrames, src, volume]);

  return null; 
};
export const MyComposition = ({ photos = [] }: MyCompositionProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 👇 强力兜底：如果没传够 14 张，强制用默认图片填满，绝对不让 index 越界
  const finalPhotos = (photos && photos.length === 14) ? photos : [
    '1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg', '6.jpg', '7.jpg',
    '8.jpg', '9.jpg', '10.jpg', '11.jpg', '12.jpg', '13.jpg', '14.jpg'
  ];

  const INSERT_START = 30; 
  const INSERT_END = 60;   
  const PLAY_START = 120;   
  const timePerPhoto = 60; 

  const reelY = interpolate(frame, [0, INSERT_START, INSERT_END], [-200, -200, 550], { extrapolateRight: 'clamp' });
  const reelScale = interpolate(frame, [INSERT_START, INSERT_END], [0.8, 0.7], { extrapolateRight: 'clamp' });
  const bgOpacity = frame >= INSERT_END ? 0 : 1;

  // 👇 核心修复：按钮按下后，延迟 6 帧（0.2秒）再切图
  const photoDelay = 6; 
  const currentStep = frame < (PLAY_START + photoDelay) ? 0 : Math.floor((frame - (PLAY_START + photoDelay)) / timePerPhoto) + 1;
  
  // 限制不能超过 6 次
  const safeCurrentStep = Math.min(currentStep, 6);
  
  const imgIndex1 = (safeCurrentStep * 2) % 14;
  const imgIndex2 = (safeCurrentStep * 2 + 1) % 14;

  // 👇 再次兜底：就算索引算错了，也取安全的值
  const img1 = finalPhotos[imgIndex1] || finalPhotos[0];
  const img2 = finalPhotos[imgIndex2] || finalPhotos[1];

  const smoothRotation = spring({
    frame: frame < (PLAY_START + photoDelay) ? 0 : frame - ((PLAY_START + photoDelay) + currentStep * timePerPhoto),
    fps,
    config: { damping: 40, stiffness: 400, mass: 0.5 },
  });

  const finalRotation = interpolate(smoothRotation, [0, 1], [(currentStep - 1) * (360 / 14), currentStep * (360 / 14)], { extrapolateRight: 'clamp' });

  const buttonPush = frame < PLAY_START ? 0 : interpolate((frame - PLAY_START) % timePerPhoto, [0, 5, 15, 60], [0, -20, 0, 0], { extrapolateRight: 'clamp' });
    // 👇 计算 6 次按钮按下的帧数（用于播放机械音）
  const clickFrames = Array.from({ length: 6 }).map((_, i) => PLAY_START + i * timePerPhoto);

  const featherMask = 'linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 15%, black 85%, transparent 100%)';

  return (
    <AbsoluteFill style={{ backgroundColor: 'black' }}>

      {/* 1. 胶卷盘卡入的声音 */}
<AudioPlayback 
  frame={frame} 
  targetFrame={INSERT_END - 5}  // 👈 就在这里减去 5 帧（或者 3、8，看你感觉）
  src="sfx_insert.mp3" 
  volume={0.8} 
/>

      {/* 2. 机械按钮的咔哒声 */}
      <AudioPlayback frame={frame} targetFrames={clickFrames} src="sfx_click.mp3" volume={1} />

      {/* 下面是你原本的 <Img src={staticFile('bg.jpg')} ... /> 代码，不要动 */}     
      <Img src={staticFile('bg.jpg')} style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', opacity: bgOpacity }} />

      {/* 文字标题 */}
      {frame >= INSERT_END && (
        <div style={{ position: 'absolute', top: '12%', width: '100%', textAlign: 'center', zIndex: 5, opacity: spring({ frame: frame - INSERT_END, fps, config: { damping: 15 } }), transform: `translateY(${interpolate(spring({ frame: frame - INSERT_END, fps, config: { damping: 15 } }), [0, 1], [20, 0])}px)` }}>
          <div style={{ display: 'flex', flexDirection: 'column', fontFamily: '"Courier New", Courier, monospace', fontSize: '72px', color: '#1E90FF', letterSpacing: '6px', fontWeight: 'bold', textTransform: 'uppercase', lineHeight: '1.2', textShadow: '0 0 15px rgba(30, 144, 255, 0.8)' }}>
            <span>Travel</span><span>Memories</span>
          </div>
        </div>
      )}

      {/* 双图放大展示区 (Z-index 提高到 15，防止被黑屏遮盖) */}
      {frame >= INSERT_END && (
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', zIndex: 15 }}>
          <div style={{ display: 'flex', gap: '60px', transform: 'translateY(-180px)' }}>
            
            <div style={{ width: '450px', height: '600px', overflow: 'hidden', WebkitMaskImage: featherMask, WebkitMaskComposite: 'source-in', maskImage: featherMask, maskComposite: 'intersect', transform: `scale(${spring({ frame: frame - INSERT_END, fps, config: { damping: 12 } })})` }}>
              <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                <Img src={img1} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <Img src={staticFile('grain.png')} style={{ position: 'absolute', top: `calc(0px + ${Math.random() * 10}px)`, left: `calc(0px + ${Math.random() * 10}px)`, width: '110%', height: '110%', objectFit: 'cover', opacity: 0.8, mixBlendMode: 'overlay', pointerEvents: 'none' }} />
              </div>
            </div>

            <div style={{ width: '450px', height: '600px', overflow: 'hidden', WebkitMaskImage: featherMask, WebkitMaskComposite: 'source-in', maskImage: featherMask, maskComposite: 'intersect', transform: `scale(${spring({ frame: frame - INSERT_END, fps, config: { damping: 12 } })})` }}>
              <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                <Img src={img2} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <Img src={staticFile('grain.png')} style={{ position: 'absolute', top: `calc(0px + ${Math.random() * 10}px)`, left: `calc(0px + ${Math.random() * 10}px)`, width: '110%', height: '110%', objectFit: 'cover', opacity: 0.4, mixBlendMode: 'overlay', pointerEvents: 'none' }} />
              </div>
            </div>

          </div>
        </AbsoluteFill>
      )}

      {/* 胶片盘与照片 */}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', zIndex: 5 }}>
        <div style={{ width: '900px', height: '900px', position: 'relative', transform: `translateY(${reelY}px) scale(${reelScale}) rotate(${finalRotation}deg)` }}>
          
          <Img src={staticFile('reel.png')} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'contain', zIndex: 10 }} />

          <div style={{ position: 'absolute', width: '100%', height: '100%', transform: `translateX(-18px) translateY(-12px)` }}>
            {finalPhotos.map((photo, index) => {
              const angle = (index * (360 / 14)) - 90 + 13.5;
              const radius = 324; 
              const x = Math.cos((angle * Math.PI) / 180) * radius;
              const y = Math.sin((angle * Math.PI) / 180) * radius;
              const tiltAngle = angle + 90;

              return (
                <div key={index} style={{
                    position: 'absolute',
                    left: `calc(50% + ${x}px - 47.5px)`, 
                    top: `calc(50% + ${y}px - 50px)`,   
                    width: '130px', height: '133px',
                    borderRadius: '8px', overflow: 'hidden',
                    // 👇 就是这行，把两个旋转合并成一个
                    transform: `rotate(${tiltAngle}deg)`,
                    zIndex: 9,
                  }}>
                  <Img src={photo} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              );
            })}
          </div>

        </div>
      </AbsoluteFill>

      {/* 机器本体 */}
      <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', zIndex: 20, paddingBottom: '80px' }}>
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', width: '800px', transform: 'translateX(20px)' }}>
          <Img src={staticFile('machine.png')} style={{ width: '100%', objectFit: 'contain', zIndex: 20 }} />
          <div style={{ position: 'absolute', top: 45, left: -10, width: '100%', height: '100%', zIndex: 10, transform: `translateX(${buttonPush}px) rotate(-5deg)` }}>
            <Img src={staticFile('machinebutton.png')} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
        </div>
      </AbsoluteFill>

    </AbsoluteFill>
  );
};