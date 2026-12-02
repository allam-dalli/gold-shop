import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Home, ShoppingBag, Smartphone, Move } from 'lucide-react';

const isIOS = () => {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || 
         (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
};

const isTouch = () => {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
};

const LAYER_DEPTHS = [-240, -150, -80, -20, 80, 150, 300];

const useParallax = () => {
  const layerRefs = useRef([]);
  const moonRef = useRef(null);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const lastTouchRef = useRef({ x: 0, y: 0 });
  const gyroActiveRef = useRef(false);

  useEffect(() => {
    let rafId;
    const target = targetRef.current;
    const current = currentRef.current;

    // 🖱️ ماوس (دسکتاپ)
    const handleMouse = (e) => {
      if (e.sourceCapabilities?.firesTouchEvents) return;
      target.x = e.clientX / window.innerWidth - 0.5;
      target.y = e.clientY / window.innerHeight - 0.5;
    };

    // 👆 کشیدن انگشت (همه دستگاه‌های لمسی)
    const handleTouchStart = (e) => {
      const t = e.touches[0];
      if (t) {
        lastTouchRef.current.x = t.clientX;
        lastTouchRef.current.y = t.clientY;
      }
      setShowHint(false);
    };
    const handleTouchMove = (e) => {
      const t = e.touches[0];
      if (!t) return;
      const dx = (t.clientX - lastTouchRef.current.x) / window.innerWidth;
      const dy = (t.clientY - lastTouchRef.current.y) / window.innerHeight;
      target.x = Math.max(-0.6, Math.min(0.6, target.x + dx * 5));
      target.y = Math.max(-0.6, Math.min(0.6, target.y + dy * 5));
      lastTouchRef.current.x = t.clientX;
      lastTouchRef.current.y = t.clientY;
    };

    // 📱 ژیروسکوپ (فقط اگر HTTPS و سنسور موجود)
    const handleOrientation = (e) => {
      if (e.gamma === null && e.beta === null) return;
      gyroActiveRef.current = true;
      setShowHint(false);
      target.x = Math.max(-0.6, Math.min(0.6, (e.gamma || 0) / 45));
      target.y = Math.max(-0.6, Math.min(0.6, ((e.beta || 0) - 40) / 90));
    };

    // 📳 شتاب‌سنج (پشتیبان برای گوشی‌های بدون ژیروسکوپ)
    const handleMotion = (e) => {
      if (gyroActiveRef.current) return; // اگر ژیرو کار می‌کند، شتاب‌سنج را نادیده بگیر
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      target.x = Math.max(-0.6, Math.min(0.6, (acc.x || 0) / 25));
      target.y = Math.max(-0.6, Math.min(0.6, (acc.y || 0) / 25));
    };

    // حلقه انیمیشن
    const animate = () => {
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;

      layerRefs.current.forEach((ref, i) => {
        if (!ref) return;
        const depth = LAYER_DEPTHS[i];
        ref.style.transform = `translate3d(${current.x * depth}px, ${current.y * depth}px, 0)`;
      });

      if (moonRef.current) {
        moonRef.current.style.transform = `translate3d(${current.x * -60}px, ${current.y * -60}px, 0)`;
      }

      rafId = requestAnimationFrame(animate);
    };

    // اتصال event ها
    window.addEventListener('mousemove', handleMouse, { passive: true });
    
    if (isTouch()) {
      window.addEventListener('touchstart', handleTouchStart, { passive: true });
      window.addEventListener('touchmove', handleTouchMove, { passive: true });
      setShowHint(true); // نشان دادن راهنما در موبایل
    }

    if (!isIOS()) {
      // اندروید - تلاش برای فعال‌سازی سنسورها (فقط در HTTPS کار می‌کند)
      window.addEventListener('deviceorientation', handleOrientation);
      window.addEventListener('devicemotion', handleMotion);
    } else {
      // iOS - دکمه درخواست مجوز
      if (typeof DeviceOrientationEvent !== 'undefined' &&
          typeof DeviceOrientationEvent.requestPermission === 'function') {
        setNeedsPermission(true);
      }
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('mousemove', handleMouse);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('devicemotion', handleMotion);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // فعال‌سازی ژیروسکوپ iOS
  const enableGyro = useCallback(async () => {
    if (typeof DeviceOrientationEvent === 'undefined' || 
        typeof DeviceOrientationEvent.requestPermission !== 'function') return;

    try {
      const target = targetRef.current;
      const handleOrientation = (e) => {
        if (e.gamma === null && e.beta === null) return;
        gyroActiveRef.current = true;
        setShowHint(false);
        target.x = Math.max(-0.6, Math.min(0.6, (e.gamma || 0) / 45));
        target.y = Math.max(-0.6, Math.min(0.6, ((e.beta || 0) - 40) / 90));
      };

      // ⚠️ listener قبل از await اضافه شود
      window.addEventListener('deviceorientation', handleOrientation);

      const state = await DeviceOrientationEvent.requestPermission();
      if (state === 'granted') {
        setNeedsPermission(false);
      } else {
        window.removeEventListener('deviceorientation', handleOrientation);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  return { layerRefs, moonRef, needsPermission, enableGyro, showHint };
};

// کلوخه‌ها با React.memo برای عملکرد بهتر
const GoldNugget = React.memo(({ x, y, scale }) => (
  <g style={{ transform: `translate(${x}px, ${y}px) scale(${scale})`, transformOrigin: 'center', transformBox: 'fill-box' }}>
    <polygon points="50,10 90,30 100,70 70,95 20,85 5,50" fill="url(#goldGradient)" />
    <polygon points="50,10 70,40 100,70 70,95 50,60" fill="url(#goldHighlight)" />
    <polygon points="50,10 30,30 5,50 30,60 50,60" fill="url(#goldShadow)" />
    <circle cx="75" cy="35" r="2.5" fill="#FFF8D6" opacity="0.9" />
  </g>
));

const EngravedGoldNugget = React.memo(({ x, y, scale, text = "طلا" }) => (
  <g style={{ transform: `translate(${x}px, ${y}px) scale(${scale})`, transformOrigin: 'center', transformBox: 'fill-box' }}>
    <polygon points="50,10 90,30 100,70 70,95 20,85 5,50" fill="url(#goldGradient)" />
    <polygon points="50,10 70,40 100,70 70,95 50,60" fill="url(#goldHighlight)" />
    <polygon points="50,10 30,30 5,50 30,60 50,60" fill="url(#goldShadow)" />
    <text x="52" y="63" textAnchor="middle" fontSize="14" fontWeight="800" fill="#3D2E08" opacity="0.85" fontFamily="Vazirmatn, Tahoma, sans-serif" style={{ direction: 'rtl' }}>{text}</text>
    <text x="50" y="61" textAnchor="middle" fontSize="14" fontWeight="800" fill="#FFF8D6" opacity="0.7" fontFamily="Vazirmatn, Tahoma, sans-serif" style={{ direction: 'rtl' }}>{text}</text>
    <circle cx="75" cy="35" r="2.5" fill="#FFF8D6" opacity="0.9" />
  </g>
));

const Canyon = () => {
  const { layerRefs, moonRef, needsPermission, enableGyro, showHint } = useParallax();

  return (
    <>
      <svg viewBox="0 0 2000 720" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'block' }}>
        <defs>
          <linearGradient id="skyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0A1628" />
            <stop offset="50%" stopColor="#152235" />
            <stop offset="100%" stopColor="#2A3448" />
          </linearGradient>
          <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5E6B8" stopOpacity="0.35" />
            <stop offset="40%" stopColor="#E5C158" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#0A1628" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="horizonGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.4" />
            <stop offset="50%" stopColor="#8B6914" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#0A1628" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F7E8A0" />
            <stop offset="30%" stopColor="#E5C158" />
            <stop offset="70%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#8B6914" />
          </linearGradient>
          <linearGradient id="goldHighlight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFDE8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="goldShadow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8B6914" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#3D2E08" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        <rect width="2000" height="720" fill="url(#skyGradient)" />

        <g opacity="0.4">
          <circle cx="200" cy="100" r="1.5" fill="#F5F5F0" />
          <circle cx="450" cy="60" r="1" fill="#F5F5F0" />
          <circle cx="680" cy="140" r="1.5" fill="#F5F5F0" />
          <circle cx="900" cy="80" r="1" fill="#F5F5F0" />
          <circle cx="1150" cy="50" r="1.5" fill="#F5F5F0" />
          <circle cx="1700" cy="100" r="1" fill="#F5F5F0" />
          <circle cx="1850" cy="180" r="1.5" fill="#F5F5F0" />
          <circle cx="350" cy="200" r="1" fill="#F5F5F0" />
          <circle cx="1400" cy="220" r="1" fill="#F5F5F0" />
        </g>

        <g ref={moonRef} style={{ willChange: 'transform' }}>
          <circle cx="1550" cy="160" r="220" fill="url(#moonGlow)" />
          <circle cx="1550" cy="160" r="45" fill="#F5E6B8" opacity="0.95" />
          <circle cx="1535" cy="150" r="8" fill="#E8D9B0" opacity="0.4" />
          <circle cx="1565" cy="175" r="5" fill="#E8D9B0" opacity="0.3" />
        </g>

        <path fill="#0F1E30" d="M0,500 L200,380 L400,450 L600,340 L800,420 L1000,360 L1250,440 L1450,380 L1700,450 L2000,380 L2000,720 L0,720 Z" />
        <path fill="#152540" d="M0,580 L300,470 L550,540 L800,450 L1050,530 L1300,470 L1550,550 L1800,490 L2000,540 L2000,720 L0,720 Z" />

        <ellipse cx="1000" cy="620" rx="1400" ry="220" fill="url(#horizonGlow)" style={{ mixBlendMode: 'screen' }} />

        <g ref={(el) => (layerRefs.current[0] = el)} style={{ willChange: 'transform', opacity: 0.2 }}>
          <GoldNugget x={200} y={400} scale={0.15} />
          <GoldNugget x={450} y={430} scale={0.18} />
          <GoldNugget x={700} y={410} scale={0.16} />
          <GoldNugget x={950} y={440} scale={0.14} />
          <GoldNugget x={1250} y={420} scale={0.17} />
          <GoldNugget x={1550} y={430} scale={0.15} />
        </g>

        <g ref={(el) => (layerRefs.current[1] = el)} style={{ willChange: 'transform', opacity: 0.45 }}>
          <GoldNugget x={120} y={470} scale={0.25} />
          <GoldNugget x={380} y={500} scale={0.28} />
          <GoldNugget x={620} y={480} scale={0.22} />
          <GoldNugget x={850} y={510} scale={0.26} />
          <GoldNugget x={1100} y={490} scale={0.24} />
          <GoldNugget x={1380} y={500} scale={0.27} />
          <GoldNugget x={1650} y={480} scale={0.23} />
        </g>

        <text x="1000" y="280" textAnchor="middle" fill="#D4AF37" fontSize="320" fontWeight="900" opacity="0.08">۴۰۴</text>

        <g ref={(el) => (layerRefs.current[2] = el)} style={{ willChange: 'transform', opacity: 0.85 }}>
          <GoldNugget x={-30} y={580} scale={0.4} />
          <GoldNugget x={280} y={600} scale={0.45} />
          <GoldNugget x={1500} y={590} scale={0.4} />
          <GoldNugget x={1750} y={610} scale={0.42} />
        </g>

        <g ref={(el) => (layerRefs.current[3] = el)} style={{ willChange: 'transform' }}>
          <EngravedGoldNugget x={600} y={580} scale={0.55} text="گالری طلا" />
          <EngravedGoldNugget x={1150} y={600} scale={0.5} text="طلا" />
        </g>

        <path fill="#050C18" opacity="0.7" d="M0,690 L300,660 L600,680 L900,655 L1200,675 L1500,660 L1800,680 L2000,665 L2000,720 L0,720 Z" />

        <g ref={(el) => (layerRefs.current[4] = el)} style={{ willChange: 'transform', filter: 'brightness(0.5)' }}>
          <GoldNugget x={150} y={680} scale={0.6} />
          <GoldNugget x={800} y={700} scale={0.7} />
          <GoldNugget x={1550} y={690} scale={0.65} />
        </g>

        <g ref={(el) => (layerRefs.current[5] = el)} style={{ willChange: 'transform', filter: 'brightness(0.25) blur(3px)' }}>
          <GoldNugget x={-100} y={740} scale={0.8} />
          <GoldNugget x={550} y={760} scale={0.9} />
          <GoldNugget x={1450} y={750} scale={0.85} />
        </g>
      </svg>

      {/* راهنما برای موبایل - بکشید */}
      {showHint && (
        <div
          style={{
            position: 'absolute',
            bottom: '100px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 20,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '9999px',
            backgroundColor: 'rgba(10,22,40,0.85)',
            border: '1px solid rgba(212,175,55,0.4)',
            color: '#F5E6B8',
            fontWeight: '500',
            fontSize: '13px',
            backdropFilter: 'blur(10px)',
            animation: 'fadeInOut 4s ease forwards',
            pointerEvents: 'none',
          }}
        >
          <Move size={16} />
          انگشت را روی صفحه بکشید
        </div>
      )}

      {/* دکمه iOS */}
      {needsPermission && (
        <button
          onClick={enableGyro}
          style={{
            position: 'absolute', bottom: '100px', left: '50%', transform: 'translateX(-50%)',
            zIndex: 20, display: 'flex', alignItems: 'center', gap: '8px',
            padding: '12px 20px', borderRadius: '9999px',
            backgroundColor: 'rgba(212,175,55,0.9)', color: '#0A1628',
            fontWeight: '700', fontSize: '14px',
            border: '1px solid rgba(255,248,214,0.5)',
            boxShadow: '0 8px 24px rgba(212,175,55,0.4)',
            cursor: 'pointer', backdropFilter: 'blur(10px)',
          }}
        >
          <Smartphone size={18} />
          برای افکت حرکت، لمس کنید
        </button>
      )}

      <style>{`
        @keyframes fadeInOut {
          0% { opacity: 0; transform: translateX(-50%) translateY(10px); }
          10% { opacity: 1; transform: translateX(-50%) translateY(0); }
          80% { opacity: 1; }
          100% { opacity: 0; transform: translateX(-50%) translateY(-10px); }
        }
      `}</style>
    </>
  );
};

export default function NotFound() {
  return (
    <div style={{ position: 'relative', width: '100%', minHeight: '100vh', backgroundColor: '#0A1628', color: '#F5F5F0', display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: 'Vazirmatn, Tahoma, sans-serif' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0, pointerEvents: 'none' }}>
        <Canyon />
      </div>

      <header style={{ position: 'relative', zIndex: 10, borderBottom: '1px solid rgba(212,175,55,0.15)', backgroundColor: 'rgba(10,22,40,0.6)', backdropFilter: 'blur(12px)' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 24px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg, #E5C158 0%, #D4AF37 50%, #8B6914 100%)', color: '#0A1628', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '18px' }}>ط</div>
            <span style={{ fontWeight: '700', fontSize: '18px', color: '#F5E6B8' }}>گالری طلا</span>
          </Link>
        </div>
      </header>

      <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 16px' }}>
        <h1 style={{ fontSize: 'clamp(44px, 9vw, 84px)', fontWeight: '900', background: 'linear-gradient(135deg, #F7E8A0 0%, #E5C158 50%, #D4AF37 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: '0 0 20px 0', lineHeight: 1.2, filter: 'drop-shadow(0 4px 20px rgba(212,175,55,0.4))' }}>
          مسیر گم‌شده
        </h1>
        <p style={{ color: '#B8BCC8', fontSize: '18px', fontWeight: '500', margin: '0 0 36px 0', maxWidth: '520px', lineHeight: 1.9, textShadow: '0 2px 12px rgba(0,0,0,0.6)' }}>
          متأسفانه صفحه‌ای که به دنبال آن بودید پیدا نشد.
          <br />
          شاید طلاهایتان را در جای دیگری جا گذاشته‌اید!
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', justifyContent: 'center' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', height: '52px', padding: '0 30px', borderRadius: '12px', background: 'linear-gradient(135deg, #F7E8A0 0%, #E5C158 50%, #D4AF37 100%)', color: '#0A1628', fontWeight: '700', fontSize: '16px', textDecoration: 'none', boxShadow: '0 10px 30px rgba(212,175,55,0.35)', border: '1px solid rgba(255,248,214,0.4)' }}>
            <Home size={20} />
            بازگشت به خانه
          </Link>
          <Link to="/shop" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', height: '52px', padding: '0 30px', borderRadius: '12px', border: '1px solid rgba(212,175,55,0.4)', color: '#F5E6B8', fontWeight: '500', fontSize: '16px', textDecoration: 'none', backgroundColor: 'rgba(10,22,40,0.5)', backdropFilter: 'blur(10px)' }}>
            <ShoppingBag size={20} />
            مشاهده فروشگاه
          </Link>
        </div>
      </div>
    </div>
  );
}