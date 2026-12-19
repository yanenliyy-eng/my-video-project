import React, { useState, useEffect, useMemo, useRef } from 'react';
import { staticFile } from 'remotion';
import { Player, PlayerRef } from '@remotion/player';
import { MyComposition } from './Composition';
import { renderMediaOnWeb } from '@remotion/web-renderer';

export const App = () => {
  const [screen, setScreen] = useState<'home' | 'upload' | 'playing'>('home'); 
  const [userPhotos, setUserPhotos] = useState<string[]>([]);
  const [isReelEntered, setIsReelEntered] = useState(false); 
  const [isEnded, setIsEnded] = useState(false); 
  const [showGallery, setShowGallery] = useState(false); 
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null); 
  const [isDownloading, setIsDownloading] = useState(false);
  
  const playerRef = useRef<PlayerRef>(null);
  const playerInputProps = useMemo(
    () => ({ photos: userPhotos.length === 14 ? userPhotos : [] }),
    [userPhotos]
  );

  useEffect(() => {
    if (screen === 'upload') {
      const timer = setTimeout(() => {
        setIsReelEntered(true);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [screen]);

  useEffect(() => {
    if (screen !== 'playing' || isEnded) {
      return;
    }

    const player = playerRef.current;
    if (!player) {
      return;
    }

    let freezeTimer: number | undefined;

    const handleEnded = () => {
      freezeTimer = window.setTimeout(() => {
        setIsEnded(true);
      }, 1000);
    };

    player.addEventListener('ended', handleEnded);
    return () => {
      player.removeEventListener('ended', handleEnded);
      if (freezeTimer !== undefined) {
        window.clearTimeout(freezeTimer);
      }
    };
  }, [screen, isEnded]); 

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const compressPromises = Array.from(files).map((file) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 1080;
            const MAX_HEIGHT = 1920;
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > MAX_WIDTH) {
                height *= MAX_WIDTH / width;
                width = MAX_WIDTH;
              }
            } else {
              if (height > MAX_HEIGHT) {
                width *= MAX_HEIGHT / height;
                height = MAX_HEIGHT;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);

            canvas.toBlob((blob) => {
              if (blob) resolve(URL.createObjectURL(blob));
              else resolve(URL.createObjectURL(file));
            }, 'image/jpeg', 0.8);
          };
          img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
      });
    });

    const newPhotos = await Promise.all(compressPromises);

    if (replaceIndex !== null) {
      const updatedPhotos = [...userPhotos];
      updatedPhotos[replaceIndex] = newPhotos[0];
      setUserPhotos(updatedPhotos);
      setReplaceIndex(null); 
      setShowGallery(false); 
    } else {
      const combined = [...userPhotos, ...newPhotos].slice(0, 14);
      setUserPhotos(combined);
    }
    e.target.value = '';
  };

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const { getBlob } = await renderMediaOnWeb({
        composition: {
          component: MyComposition,
          durationInFrames: 500,
          fps: 30,
          width: 1080,
          height: 1920,
          id: 'my-travel-reel',
          defaultProps: { photos: [] },
        },
        inputProps: { photos: userPhotos },
        videoBitrate: 'high',
        audioCodec: 'aac',
      });

      const blob = await getBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '我的旅行回忆胶片.mp4';
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('视频生成失败:', error);
      alert('生成视频失败，请确保使用的是最新版 Chrome 浏览器。');
    } finally {
      setIsDownloading(false);
    }
  };

  const MobileContainer = ({ children }: { children: React.ReactNode }) => (
    <div style={{ 
      width: '100vw', height: '100dvh', minHeight: '100vh',
      backgroundColor: '#FDFBF7',
      display: 'flex', justifyContent: 'center', alignItems: 'center', 
      overflow: 'hidden', position: 'fixed', top: 0, left: 0
    }}>
      <div style={{ 
        width: '100%', maxWidth: '450px', height: '100%', 
        position: 'relative', backgroundColor: '#FDFBF7', overflow: 'hidden',
      }}>
        {children}
      </div>
    </div>
  );

  // 1. 主页
  if (screen === 'home') {
    return (
      <MobileContainer>
        <div aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', backgroundImage: `url("${staticFile('home-bg-v2.jpg')}?v=2")`, backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat', zIndex: 0 }} />
        
        <div style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }}>
          
          <div style={{ 
            position: 'absolute', top: '45%', left: '50%', transform: 'translate(-50%, -50%)',
            display: 'grid', gridTemplateColumns: 'repeat(2, 110px)', gap: '15px'
          }}>
            <div 
              onClick={() => setScreen('upload')}
              style={{ 
                cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                width: '110px', height: '110px', 
                backgroundImage: `url(${staticFile('square-bg.png')})`,
                backgroundSize: '100% 100%',
                backgroundRepeat: 'no-repeat',
                borderRadius: '14px',
                transition: 'all 0.2s',
                filter: 'drop-shadow(0px 6px 0px rgba(201, 42, 42, 0.6))'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              <img src={staticFile('icon-machine-1.png')} style={{ width: '55px', objectFit: 'contain', marginBottom: '4px', marginTop: '10px' }} />
              <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#C92A2A' }}>胶片放映机</span>
            </div>

            {[2, 3, 4].map((item) => (
              <div key={item} style={{ 
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                width: '110px', height: '110px', 
                backgroundImage: `url(${staticFile('square-bg.png')})`,
                backgroundSize: '100% 100%',
                backgroundRepeat: 'no-repeat',
                borderRadius: '14px',
                opacity: 0.8,
                cursor: 'not-allowed',
                filter: 'drop-shadow(0px 6px 0px rgba(201, 42, 42, 0.3))'
              }}>
                <div style={{ width: '55px', height: '55px', backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: '10px', marginBottom: '4px', marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', color: '#C92A2A' }}>
                  ?
                </div>
                <span style={{ fontSize: '12px', color: '#C92A2A' }}>敬请期待</span>
              </div>
            ))}
          </div>

          <div style={{ position: 'absolute', bottom: '12%', width: '100%', display: 'flex', justifyContent: 'center' }}>
            <div style={{ 
              backgroundColor: 'rgba(255,255,255,0.8)', padding: '6px 16px', borderRadius: '8px', 
              border: '1px dashed #C92A2A', color: '#C92A2A', fontSize: '10px', 
              textAlign: 'center', lineHeight: '1.4' 
            }}>
              🔒 您的照片均在浏览器本地渲染，<br/>绝不会上传或保存到任何服务器。
            </div>
          </div>

        </div>
      </MobileContainer>
    );
  }

  // 2. 播放页
  if (screen === 'playing') {
    return (
      <MobileContainer>
        <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center', position: 'relative', backgroundColor: '#000' }}>
          
          <Player
            key={isEnded ? 'ended' : 'playing'}
            ref={playerRef}
            component={MyComposition}
            inputProps={playerInputProps}
            durationInFrames={500}
            compositionWidth={1080}
            compositionHeight={1920}
            fps={30}
            controls={false}
            autoPlay={!isEnded}
            moveToBeginningWhenEnded={false}
            style={{ width: '100%', height: '100%' }}
          />

          <button 
            onClick={() => { 
              setScreen('home'); 
              setIsEnded(false); 
              setUserPhotos([]); 
            }}
            style={{
              position: 'absolute', top: '20px', right: '20px', zIndex: 99999,
              width: '44px', height: '44px', 
              backgroundColor: 'transparent', border: 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', padding: 0
            }}
          >
            <img 
              src={staticFile('home-icon.png')} 
              style={{ 
                width: '44px', height: '44px', objectFit: 'contain',
                filter: 'drop-shadow(2px 2px 0px rgba(201, 42, 42, 0.4))'
              }} 
            />
          </button>

          {isEnded && (
          <div style={{ 
            position: 'absolute', bottom: '60px', left: '50%', transform: 'translateX(-50%)', 
            display: 'flex', flexDirection: 'row', justifyContent: 'space-between', gap: '10px', 
            zIndex: 99999, width: '58%'
          }}>
            <button 
              onClick={() => { 
                setScreen('upload'); 
                setIsEnded(false); 
              }}
              style={{ 
                flex: 1, padding: '8px 0', borderRadius: '8px', 
                backgroundColor: 'rgba(255,255,255,0.9)', border: '2px solid #C92A2A', 
                color: '#C92A2A', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px'
              }}
            >
              重新选择
            </button>
            <button 
              onClick={handleDownload}
              disabled={isDownloading}
              style={{ 
                flex: 1, padding: '8px 0', borderRadius: '8px', 
                backgroundColor: 'rgba(255,255,255,0.9)', border: '2px solid #C92A2A', 
                color: '#C92A2A', cursor: isDownloading ? 'wait' : 'pointer', 
                fontWeight: 'bold', fontSize: '13px', opacity: isDownloading ? 0.6 : 1
              }}
            >
              {isDownloading ? '生成中...' : '下载视频'}
            </button>
          </div>
          )}

          {isEnded && (
            <button 
              onClick={() => setIsEnded(false)}
              style={{ 
                position: 'absolute', top: 'calc(50% - min(29.2vw, 131.4px))', left: '50%', transform: 'translate(-50%, -50%)', 
                padding: '12px 30px', fontSize: '16px', borderRadius: '8px', 
                backgroundColor: 'rgba(255,255,255,0.9)', border: '2px solid #C92A2A', 
                color: '#C92A2A', cursor: 'pointer', fontWeight: 'bold', zIndex: 99999 
              }}
            >
              重新播放
            </button>
          )}
        </div>
      </MobileContainer>
    );
  }

  // 3. 上传页
  return (
    <MobileContainer>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          backgroundImage: `url("${staticFile('machine1-bg.jpg')}?v=2")`,
          backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat', zIndex: 0
        }}
      />
      
      <button 
        onClick={() => { 
          setScreen('home'); 
          setUserPhotos([]); 
        }}
        style={{
          position: 'absolute', top: '20px', right: '20px', zIndex: 100,
          width: '44px', height: '44px', 
          backgroundColor: 'transparent', border: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', padding: 0
        }}
      >
        <img 
          src={staticFile('home-icon.png')} 
          style={{ 
            width: '44px', height: '44px', objectFit: 'contain',
            filter: 'drop-shadow(2px 2px 0px rgba(201, 42, 42, 0.4))'
          }} 
        />
      </button>

      <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1 }}>
        
        <div style={{ 
          position: 'absolute', top: '35%', left: '50%', 
          transform: isReelEntered ? 'translate(-50%, -50%) rotate(0deg)' : 'translate(50px, -50%) rotate(180deg)', 
          transition: 'transform 1.5s cubic-bezier(0.34, 1.56, 0.64, 1)', 
          width: '320px', height: '320px', zIndex: 1 
        }}>
          {userPhotos.map((photo, index) => {
            const angle = (index * (360 / 14)) - 90 + 13.5; 
            const radius = 110; 
            const x = Math.cos((angle * Math.PI) / 180) * radius;
            const y = Math.sin((angle * Math.PI) / 180) * radius;
            return (
              <div key={index} style={{ position: 'absolute', left: `calc(50% + ${x}px - 25px)`, top: `calc(50% + ${y}px - 30px)`, width: '50px', height: '60px', borderRadius: '4px', overflow: 'hidden', transform: `translate(0px, 0px) rotate(${angle + 90}deg)` }}>
                <img src={photo} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            );
          })}
          <img src={staticFile('reel.png')} style={{ width: '100%', position: 'relative', zIndex: 2 }} />
        </div>
        
        <div style={{ 
          position: 'absolute', 
          bottom: '70px', 
          left: '50%', 
          transform: 'translateX(-50%)', 
          width: '280px', 
          zIndex: 2, 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center' 
        }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <img src={staticFile('machine.png')} style={{ width: '100%', display: 'block' }} />
            <img src={staticFile('machinebutton.png')} style={{ position: 'absolute', top: 15, left: 0, width: '100%', height: '100%', transform: 'rotate(-5deg)', zIndex: -1 }} />
          </div>

          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', paddingBottom: '10px' }}>
            <div style={{ color: '#C92A2A', fontSize: '13px', marginBottom: '10px', fontWeight: 'bold' }}>
              已选择 {userPhotos.length} / 14 张
            </div>
            <input type="file" multiple={replaceIndex === null} accept="image/*" id="photo-upload" style={{ display: 'none' }} onChange={handlePhotoUpload} />
            <div style={{ display: 'flex', gap: '10px' }}>
              {userPhotos.length === 0 ? (
                <label htmlFor="photo-upload" style={{ padding: '8px 16px', fontSize: '13px', borderRadius: '8px', cursor: 'pointer', backgroundColor: 'rgba(255,255,255,0.8)', border: '2px solid #C92A2A', color: '#C92A2A', fontWeight: 'bold' }}>选择 14 张照片</label>
              ) : userPhotos.length < 14 ? (
                <label htmlFor="photo-upload" style={{ padding: '8px 16px', fontSize: '13px', borderRadius: '8px', cursor: 'pointer', backgroundColor: 'rgba(255,255,255,0.8)', border: '2px solid #C92A2A', color: '#C92A2A', fontWeight: 'bold' }}>继续选择 (还差 {14 - userPhotos.length} 张)</label>
              ) : (
                <button onClick={() => setShowGallery(true)} style={{ padding: '8px 16px', fontSize: '13px', borderRadius: '8px', cursor: 'pointer', backgroundColor: 'rgba(255,255,255,0.8)', border: '2px solid #C92A2A', color: '#C92A2A', fontWeight: 'bold' }}>重新选择</button>
              )}
              <button 
                onClick={() => { 
                  if (userPhotos.length === 14) { 
                    setScreen('playing'); 
                  } else alert('请先选择满 14 张照片哦！'); 
                }} 
                style={{ padding: '8px 16px', fontSize: '13px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.8)', border: '2px solid #C92A2A', color: '#C92A2A', cursor: userPhotos.length === 14 ? 'pointer' : 'not-allowed', fontWeight: 'bold' }}
              >
                推入放映
              </button>
            </div>
          </div>
        </div>
      </div>

      {showGallery && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(253,251,247,0.95)', zIndex: 99999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h3 style={{ color: '#C92A2A', marginBottom: '20px', fontSize: '18px', borderBottom: '2px dashed #C92A2A', paddingBottom: '5px' }}>点击要替换的照片</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', maxWidth: '320px', padding: '20px', backgroundColor: '#fff', borderRadius: '12px', border: '2px solid #C92A2A' }}>
            {userPhotos.map((photo, idx) => (
              <label key={idx} onClick={() => { setReplaceIndex(idx); const input = document.getElementById('photo-upload') as HTMLInputElement; if (input) input.value = ''; }} htmlFor="photo-upload" style={{ width: '65px', height: '65px', borderRadius: '8px', overflow: 'hidden', cursor: 'pointer', border: '1px solid #C92A2A' }}>
                <img src={photo} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </label>
            ))}
          </div>
          <button onClick={() => setShowGallery(false)} style={{ marginTop: '30px', padding: '10px 30px', fontSize: '16px', borderRadius: '8px', border: '2px solid #C92A2A', cursor: 'pointer', backgroundColor: 'rgba(255,255,255,0.8)', color: '#C92A2A', fontWeight: 'bold' }}>取消</button>
        </div>
      )}
    </MobileContainer>
  );
};