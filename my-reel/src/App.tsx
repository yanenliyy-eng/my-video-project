import React, { useState, useEffect, useRef } from 'react';
import { staticFile } from 'remotion';
import { Player, PlayerRef } from '@remotion/player';
import { MyComposition } from './Composition';
import { renderMediaOnWeb } from '@remotion/web-renderer';

export const App = () => {
  const [userPhotos, setUserPhotos] = useState<string[]>([]);
  const [isReelEntered, setIsReelEntered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isEnded, setIsEnded] = useState(false); 
  const [showGallery, setShowGallery] = useState(false); 
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null); 
  const [isDownloading, setIsDownloading] = useState(false); // 新增：下载 Loading 状态
  
  const playerRef = useRef<PlayerRef>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsReelEntered(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  // 监听视频是否播放结束
  useEffect(() => {
    if (isPlaying && !isEnded) {
      const timer = setTimeout(() => {
        if (playerRef.current) {
          playerRef.current.seekTo(0); 
          playerRef.current.pause();   
        }
        setIsEnded(true);
      }, 16500); 
      
      return () => clearTimeout(timer);
    }
  }, [isPlaying, isEnded]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newPhotos = Array.from(files).map(file => URL.createObjectURL(file));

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
      // 1. 在浏览器中直接渲染视频
      const { getBlob } = await renderMediaOnWeb({
        composition: {
          component: MyComposition,
          durationInFrames: 500, // 必须和 Player 保持一致
          fps: 30,               // 必须和 Player 保持一致
          width: 1080,           // 必须和 Player 保持一致
          height: 1920,          // 必须和 Player 保持一致
          id: 'my-travel-reel',
        },
        inputProps: { photos: userPhotos }, // 传入照片数据
        videoBitrate: 'high',  // 视频画质
      });

      // 2. 获取生成的视频文件
      const blob = await getBlob();

      // 3. 触发下载
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '我的旅行回忆胶片.mp4'; // 改成 mp4 格式
      a.click();
      
      // 4. 释放内存
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('视频生成失败:', error);
      alert('生成视频失败，请确保使用的是最新版 Chrome 浏览器。');
    } finally {
      setIsDownloading(false);
    }
  };

  // 播放页
  if (isPlaying) {
    return (
      <div style={{ width: '100vw', height: '100vh', backgroundColor: '#000', display: 'flex', justifyContent: 'center', position: 'relative' }}>
        
        <Player
          ref={playerRef}
          component={MyComposition}
          inputProps={{ photos: userPhotos.length === 14 ? userPhotos : [] }}
          durationInFrames={500}
          compositionWidth={1080}
          compositionHeight={1920}
          fps={30}
          autoPlay
          controls={false}
          style={{ width: '100%', maxWidth: '450px', height: '100%' }}
        />

        <div style={{ 
          position: 'absolute', bottom: '30px', left: '50%', transform: 'translateX(-50%)', 
          display: 'flex', flexDirection: 'row', justifyContent: 'space-between', gap: '15px', 
          zIndex: 99999, width: '60%', maxWidth: '280px'
        }}>
          <button 
            onClick={() => { setIsPlaying(false); setIsEnded(false); }}
            style={{ flex: 1, padding: '14px 0', borderRadius: '30px', backgroundColor: 'rgba(255, 255, 255, 0.9)', color: '#333', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', backdropFilter: 'blur(10px)' }}
          >
            重新选择
          </button>
          
          <button 
            onClick={handleDownload}
            disabled={isDownloading}
            style={{ flex: 1, padding: '14px 0', borderRadius: '30px', backgroundColor: isDownloading ? '#999' : 'rgba(255, 255, 255, 0.9)', color: '#333', border: 'none', cursor: isDownloading ? 'wait' : 'pointer', fontWeight: 'bold', fontSize: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', backdropFilter: 'blur(10px)' }}
          >
            {isDownloading ? '正在生成...' : '下载视频'}
          </button>
        </div>

        {isEnded && (
          <>
            <div style={{
              position: 'absolute', top: '12%', left: '50%', transform: 'translateX(-50%)',
              zIndex: 99999, fontFamily: '"Courier New", Courier, monospace', fontSize: '64px',
              color: '#1E90FF', fontWeight: 'bold', letterSpacing: '6px', textTransform: 'uppercase',
              textShadow: '0 0 15px rgba(30, 144, 255, 0.8)'
            }}>
              Memories
            </div>

            <button 
              onClick={() => {
                setIsEnded(false);
                if (playerRef.current) {
                  playerRef.current.seekTo(0);
                  playerRef.current.play();
                }
              }}
              style={{
                position: 'absolute', top: '35%', left: '50%', transform: 'translateX(-50%)',
                padding: '12px 30px', fontSize: '18px', borderRadius: '30px',
                backgroundColor: 'rgba(255, 255, 255, 0.95)', color: '#333', border: 'none', 
                cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 4px 15px rgba(0,0,0,0.5)', zIndex: 99999
              }}
            >
              重新播放
            </button>
          </>
        )}
      </div>
    );
  }

  // 首页
  return (
    <div style={{ width: '100vw', height: '100vh', backgroundColor: '#222', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif', overflow: 'hidden' }}>
      
      <div style={{ 
        position: 'relative', width: '100%', maxWidth: '450px', height: '100vh', maxHeight: '800px', 
        backgroundColor: '#111', overflow: 'hidden', borderRadius: '20px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
      }}>

        <img src={staticFile('bg.jpg')} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8, zIndex: 0 }} />

        <div style={{ position: 'relative', width: '100%', height: '75%', display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1 }}>
          
          <div style={{ 
              position: 'absolute', top: '25%', left: '50%', 
              transform: isReelEntered ? 'translate(-50%, -50%) rotate(0deg)' : 'translate(50px, -50%) rotate(180deg)', 
              transition: 'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)', width: '320px', height: '320px', zIndex: 1 
            }}>
            
            {userPhotos.map((photo, index) => {
              const angle = (index * (360 / 14)) - 90 + 13.5; 
              const radius = 110; 
              const x = Math.cos((angle * Math.PI) / 180) * radius;
              const y = Math.sin((angle * Math.PI) / 180) * radius;
              const tiltAngle = angle + 90; 

              return (
                <div key={index} style={{
                    position: 'absolute', left: `calc(50% + ${x}px - 25px)`, top: `calc(50% + ${y}px - 30px)`,   
                    width: '50px', height: '60px', borderRadius: '4px', overflow: 'hidden',
                    transform: `translate(0px, 0px) rotate(${tiltAngle}deg)`,
                  }}>
                  <img src={photo} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              );
            })}
            <img src={staticFile('reel.png')} style={{ width: '100%', position: 'relative', zIndex: 2 }} />
          </div>
          
          <div style={{ position: 'absolute', bottom: '-8%', left: '50%', transform: 'translateX(-50%)', width: '280px', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <img src={staticFile('machine.png')} style={{ width: '100%', display: 'block' }} />
              <img src={staticFile('machinebutton.png')} style={{ position: 'absolute', top: 15, left: 0, width: '100%', height: '100%', transform: 'rotate(-5deg)', zIndex: -1 }} />
            </div>

            <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
              <div style={{ color: 'white', fontSize: '13px', marginBottom: '10px', opacity: 0.8 }}>
                已选择 {userPhotos.length} / 14 张
              </div>

              <input type="file" multiple={replaceIndex === null} accept="image/*" id="photo-upload" style={{ display: 'none' }} onChange={handlePhotoUpload} />

              <div style={{ display: 'flex', gap: '10px' }}>
                {userPhotos.length === 0 ? (
                  <label htmlFor="photo-upload" style={{ padding: '10px 15px', fontSize: '13px', borderRadius: '30px', cursor: 'pointer', backgroundColor: '#fff', color: '#333', fontWeight: 'bold', display: 'inline-block' }}>
                    选择 14 张照片
                  </label>
                ) : userPhotos.length < 14 ? (
                  <label htmlFor="photo-upload" style={{ padding: '10px 15px', fontSize: '13px', borderRadius: '30px', cursor: 'pointer', backgroundColor: '#fff', color: '#333', fontWeight: 'bold', display: 'inline-block' }}>
                    继续选择 (还差 {14 - userPhotos.length} 张)
                  </label>
                ) : (
                  <button onClick={() => setShowGallery(true)} style={{ padding: '10px 15px', fontSize: '13px', borderRadius: '30px', cursor: 'pointer', backgroundColor: '#fff', color: '#333', border: 'none', fontWeight: 'bold' }}>
                    重新选择
                  </button>
                )}

                <button 
                  onClick={() => {
                    if (userPhotos.length === 14) setIsPlaying(true);
                    else alert('请先选择满 14 张照片哦！');
                  }}
                  style={{ padding: '10px 15px', fontSize: '13px', borderRadius: '30px', backgroundColor: userPhotos.length === 14 ? '#ff4757' : '#666', color: 'white', border: 'none', cursor: userPhotos.length === 14 ? 'pointer' : 'not-allowed', fontWeight: 'bold' }}>
                  推入放映
                </button>
              </div>
            </div>
          </div>
        </div>

        {showGallery && (
          <div style={{ 
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', 
            backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 99999, 
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' 
          }}>
            <h3 style={{ color: 'white', marginBottom: '20px', fontSize: '18px' }}>点击要替换的照片</h3>
            
            <div style={{ 
              display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', maxWidth: '320px', 
              padding: '20px', backgroundColor: '#222', borderRadius: '16px'
            }}>
              {userPhotos.map((photo, idx) => (
                <label 
                  key={idx} 
                  onClick={() => {
                    setReplaceIndex(idx);
                    const input = document.getElementById('photo-upload') as HTMLInputElement;
                    if (input) input.value = '';
                  }} 
                  htmlFor="photo-upload"
                  style={{ width: '65px', height: '65px', borderRadius: '8px', overflow: 'hidden', cursor: 'pointer', border: '2px solid rgba(255,255,255,0.8)' }}
                >
                  <img src={photo} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </label>
              ))}
            </div>
            
            <button 
              onClick={() => setShowGallery(false)}
              style={{ marginTop: '30px', padding: '10px 30px', fontSize: '16px', borderRadius: '30px', border: 'none', cursor: 'pointer', backgroundColor: '#fff', color: '#333', fontWeight: 'bold' }}
            >
              取消
            </button>
          </div>
        )}

      </div>
    </div>
  );
};