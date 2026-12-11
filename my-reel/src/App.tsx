import React, { useState, useEffect, useRef } from 'react';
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

  useEffect(() => {
    if (screen === 'upload') {
      const timer = setTimeout(() => {
        setIsReelEntered(true);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [screen]);

  // 监听视频是否播放结束
  useEffect(() => {
    if (screen === 'playing' && !isEnded) {
      const timer = setTimeout(() => {
        if (playerRef.current) {
          playerRef.current.seekTo(0); 
          playerRef.current.pause();   
        }
        setIsEnded(true);
      }, 16500); 
      
      return () => clearTimeout(timer);
    }
  }, [screen, isEnded]); 

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    // 创建一个 Promise 数组，在本地压缩所有选中的图片
    const compressPromises = Array.from(files).map((file) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 1080; // 限制最大宽度
            const MAX_HEIGHT = 1920; // 限制最大高度
            let width = img.width;
            let height = img.height;

            // 计算等比例缩放后的尺寸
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

            // 压缩为 JPEG，质量为 0.8
            canvas.toBlob((blob) => {
              if (blob) {
                resolve(URL.createObjectURL(blob));
              } else {
                resolve(URL.createObjectURL(file));
              }
            }, 'image/jpeg', 0.8);
          };
          img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
      });
    });

    // 等待所有图片压缩完成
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

  // 👇 全局手机竖屏容器包裹
  const MobileContainer = ({ children }: { children: React.ReactNode }) => (
    <div style={{ 
      width: '100vw', 
      height: '100dvh', // 👈 关键：用 dvh 替代 vh，适配手机浏览器底栏
      minHeight: '100vh',
      backgroundColor: '#1a0505', // 👈 兜底底色，和你的暗红色背景融合
      display: 'flex', justifyContent: 'center', alignItems: 'center', 
      overflow: 'hidden',
      position: 'fixed', top: 0, left: 0 // 防止出现滚动条
    }}>
      <div style={{ 
        width: '100%', maxWidth: '450px', height: '100%', 
        position: 'relative', 
        backgroundColor: '#1a0505', // 👈 内层也铺满
        overflow: 'hidden',
        boxShadow: '0 0 50px rgba(0,0,0,0.8)'
      }}>
        {children}
      </div>
    </div>
  );

  // ==========================================
  // 1. 主页
  // ==========================================
  if (screen === 'home') {
    return (
      <MobileContainer>
        <img 
          src={staticFile('home-bg.jpg')} 
          style={{ 
            position: 'absolute', top: 0, left: 0, 
            width: '100%', height: '100%', 
            objectFit: 'cover', opacity: 1, zIndex: 0,
            paddingBottom: 'env(safe-area-inset-bottom)'
          }} 
        />
        
        {/* 👇 主页内容包裹层 */}
        <div style={{ 
          position: 'relative', zIndex: 2, width: '100%', height: '100%', 
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          paddingTop: '40px', // 1. 顶部间距减小，让招牌往上提
          paddingBottom: '120px' // 2. 底部留出空间，避开背景图里的桌沿
        }}>
          
          {/* 👇 1. 招牌整体改小，并往上提 */}
          <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
            <img 
              src={staticFile('new-sign.png')} 
              style={{ 
                width: '65%', // 宽度从 80% 缩小到 65%
                maxWidth: '240px', // 最大宽度从 300px 缩小到 240px
                objectFit: 'contain',
                filter: 'drop-shadow(0px 8px 16px rgba(0,0,0,0.6))' 
              }} 
            />
          </div>

          {/* 👇 2. 四个机器整体往上提，并缩小间距和尺寸 */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(2, 120px)', // 每列宽度从 140px 缩小到 120px
            gap: '15px', // 间距从 20px 缩小到 15px
            justifyContent: 'center', 
            marginTop: '20px', // 距离招牌的间距缩小，整体往上提
            width: '100%', boxSizing: 'border-box' 
          }}>
            {/* 模版 1 */}
            <div 
              onClick={() => setScreen('upload')}
              style={{ 
                cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center',
                width: '120px', // 从 140px 缩小到 120px
                height: '120px', // 从 140px 缩小到 120px
                justifyContent: 'center',
                backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '16px',
                border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)',
                transition: 'all 0.2s', boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.borderColor = '#d4a34b'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'; }}
            >
              <img src={staticFile('icon-machine-1.png')} style={{ width: '65px', objectFit: 'contain', marginBottom: '8px' }} />
              <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#fff', textShadow: '0 1px 2px #000' }}>胶片放映机</span>
            </div>

            {/* 模版 2、3、4 */}
            {[2, 3, 4].map((item) => (
              <div key={item} style={{ 
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                width: '120px', height: '120px', 
                backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: '16px',
                border: '1px dashed rgba(255,255,255,0.2)', opacity: 0.7, cursor: 'not-allowed'
              }}>
                <div style={{ width: '65px', height: '65px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '12px', marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', color: '#888' }}>
                  ?
                </div>
                <span style={{ fontSize: '13px', color: '#ccc' }}>敬请期待</span>
              </div>
            ))}
          </div>

          {/* 👇 3. 底部免责声明：改成相对定位，排在机器下方，不再绝对悬浮遮挡 */}
          <div style={{ marginTop: '40px', textAlign: 'center', width: '100%' }}>
            <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '10px', textShadow: '0 1px 2px rgba(0,0,0,0.8)', lineHeight: '1.5' }}>
              🔒 您的照片均在浏览器本地渲染，<br/>绝不会上传或保存到任何服务器。
            </div>
          </div>

        </div>
      </MobileContainer>
    );
  }

  // ==========================================
  // 2. 播放页
  // ==========================================
  if (screen === 'playing') {
    return (
      <MobileContainer>
        <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center', position: 'relative' }}>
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
            style={{ width: '100%', height: '100%' }}
          />

          <div style={{ 
            position: 'absolute', bottom: '30px', left: '50%', transform: 'translateX(-50%)', 
            display: 'flex', flexDirection: 'row', justifyContent: 'space-between', gap: '15px', 
            zIndex: 99999, width: '80%'
          }}>
            <button 
              onClick={() => { setScreen('upload'); setIsEnded(false); }}
              style={{ flex: 1, padding: '14px 0', borderRadius: '30px', backgroundColor: 'rgba(255, 255, 255, 0.9)', color: '#333', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}
            >
              重新选择
            </button>
            <button 
              onClick={handleDownload}
              disabled={isDownloading}
              style={{ flex: 1, padding: '14px 0', borderRadius: '30px', backgroundColor: isDownloading ? '#999' : '#d4a34b', color: '#fff', border: 'none', cursor: isDownloading ? 'wait' : 'pointer', fontWeight: 'bold', fontSize: '15px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}
            >
              {isDownloading ? '生成中...' : '下载视频'}
            </button>
          </div>

          {isEnded && (
            <>
              <div style={{ position: 'absolute', top: '15%', left: '50%', transform: 'translateX(-50%)', zIndex: 99999, fontFamily: '"Courier New", Courier, monospace', fontSize: '48px', color: '#1E90FF', fontWeight: 'bold', letterSpacing: '4px', textTransform: 'uppercase', textShadow: '0 0 15px rgba(30, 144, 255, 0.8)' }}>
                Memories
              </div>
              <button 
                onClick={() => { setIsEnded(false); if (playerRef.current) { playerRef.current.seekTo(0); playerRef.current.play(); } }}
                style={{ position: 'absolute', top: '35%', left: '50%', transform: 'translateX(-50%)', padding: '12px 30px', fontSize: '16px', borderRadius: '30px', backgroundColor: 'rgba(255, 255, 255, 0.95)', color: '#333', border: 'none', cursor: 'pointer', fontWeight: 'bold', zIndex: 99999 }}
              >
                重新播放
              </button>
            </>
          )}
        </div>
      </MobileContainer>
    );
  }

  // ==========================================
  // 3. 上传页
  // ==========================================
  return (
    <MobileContainer>
      <img 
        src={staticFile('bg.jpg')} 
        style={{ 
          position: 'absolute', top: 0, left: 0, 
          width: '100%', height: '100%', 
          objectFit: 'cover', opacity: 0.8, zIndex: 0,
          paddingBottom: 'env(safe-area-inset-bottom)'
        }} 
      />
      
      {/* 右上角返回按钮 */}
      <button 
        onClick={() => setScreen('home')}
        style={{
          position: 'absolute', top: '20px', right: '20px', zIndex: 100,
          width: '44px', height: '44px', borderRadius: '50%',
          backgroundColor: 'rgba(0, 0, 0, 0.4)', border: '1px solid rgba(255,255,255,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', backdropFilter: 'blur(8px)'
        }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      </button>

      <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1 }}>
        
        {/* 胶片盘区域 */}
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
        
        {/* 底部机器与按钮区域 */}
        <div style={{ position: 'absolute', bottom: '0', left: '50%', transform: 'translateX(-50%)', width: '280px', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ position: 'relative', width: '100%' }}>
            <img src={staticFile('machine.png')} style={{ width: '100%', display: 'block' }} />
            <img src={staticFile('machinebutton.png')} style={{ position: 'absolute', top: 15, left: 0, width: '100%', height: '100%', transform: 'rotate(-5deg)', zIndex: -1 }} />
          </div>

          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', paddingBottom: '30px' }}>
            <div style={{ color: 'white', fontSize: '13px', marginBottom: '10px', opacity: 0.8 }}>
              已选择 {userPhotos.length} / 14 张
            </div>
            <input type="file" multiple={replaceIndex === null} accept="image/*" id="photo-upload" style={{ display: 'none' }} onChange={handlePhotoUpload} />
            <div style={{ display: 'flex', gap: '10px' }}>
              {userPhotos.length === 0 ? (
                <label htmlFor="photo-upload" style={{ padding: '10px 15px', fontSize: '13px', borderRadius: '30px', cursor: 'pointer', backgroundColor: '#fff', color: '#333', fontWeight: 'bold' }}>选择 14 张照片</label>
              ) : userPhotos.length < 14 ? (
                <label htmlFor="photo-upload" style={{ padding: '10px 15px', fontSize: '13px', borderRadius: '30px', cursor: 'pointer', backgroundColor: '#fff', color: '#333', fontWeight: 'bold' }}>继续选择 (还差 {14 - userPhotos.length} 张)</label>
              ) : (
                <button onClick={() => setShowGallery(true)} style={{ padding: '10px 15px', fontSize: '13px', borderRadius: '30px', cursor: 'pointer', backgroundColor: '#fff', color: '#333', border: 'none', fontWeight: 'bold' }}>重新选择</button>
              )}
              <button onClick={() => { if (userPhotos.length === 14) setScreen('playing'); else alert('请先选择满 14 张照片哦！'); }} style={{ padding: '10px 15px', fontSize: '13px', borderRadius: '30px', backgroundColor: userPhotos.length === 14 ? '#ff4757' : '#666', color: 'white', border: 'none', cursor: userPhotos.length === 14 ? 'pointer' : 'not-allowed', fontWeight: 'bold' }}>推入放映</button>
            </div>
          </div>
        </div>
      </div>

      {/* 照片替换画廊 */}
      {showGallery && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 99999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h3 style={{ color: 'white', marginBottom: '20px', fontSize: '18px' }}>点击要替换的照片</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', maxWidth: '320px', padding: '20px', backgroundColor: '#222', borderRadius: '16px' }}>
            {userPhotos.map((photo, idx) => (
              <label key={idx} onClick={() => { setReplaceIndex(idx); const input = document.getElementById('photo-upload') as HTMLInputElement; if (input) input.value = ''; }} htmlFor="photo-upload" style={{ width: '65px', height: '65px', borderRadius: '8px', overflow: 'hidden', cursor: 'pointer', border: '2px solid rgba(255,255,255,0.8)' }}>
                <img src={photo} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </label>
            ))}
          </div>
          <button onClick={() => setShowGallery(false)} style={{ marginTop: '30px', padding: '10px 30px', fontSize: '16px', borderRadius: '30px', border: 'none', cursor: 'pointer', backgroundColor: '#fff', color: '#333', fontWeight: 'bold' }}>取消</button>
        </div>
      )}
    </MobileContainer>
  );
};