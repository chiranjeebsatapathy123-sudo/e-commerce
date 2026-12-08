import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import '../../styles/background.css';

const BackgroundEngine = ({ theme }) => {
  const location = useLocation();
  const containerRef = useRef(null);
  const rafRef = useRef(null);
  const [mode, setMode] = useState('ambient');

  useEffect(() => {
    const path = location.pathname;
    if (path.includes('/ai') || path.includes('/workspace')) {
      setMode('dynamic');
    } else if (path.includes('/admin')) {
      setMode('analytical');
    } else if (path.includes('/checkout') || path.includes('/cart')) {
      setMode('minimal');
    } else if (path.includes('/product')) {
      setMode('depth');
    } else {
      setMode('ambient');
    }
  }, [location.pathname]);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (prefersReducedMotion) return;

    const handleMouseMove = (e) => {
      if (rafRef.current) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      rafRef.current = requestAnimationFrame(() => {
        if (containerRef.current) {
          const x = ((clientX / window.innerWidth) * 100).toFixed(2);
          const y = ((clientY / window.innerHeight) * 100).toFixed(2);
          containerRef.current.style.setProperty('--mouse-x', `${x}%`);
          containerRef.current.style.setProperty('--mouse-y', `${y}%`);
        }
        rafRef.current = null;
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [prefersReducedMotion]);

  return (
    <div
      ref={containerRef}
      style={{ '--mouse-x': '50%', '--mouse-y': '50%' }}
      className={`bg-engine mode-${mode} theme-${theme} ${prefersReducedMotion ? 'reduced-motion' : ''}`}
    >
      <div className="bg-ambient-layer"></div>

      {/* Zero-rerender GPU Spotlight Cursor Effect */}
      <div
        className="bg-cursor-spotlight"
        style={{
          background:
            'radial-gradient(circle at var(--mouse-x) var(--mouse-y), rgba(99, 102, 241, 0.14) 0%, transparent 42%)',
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1
        }}
      />

      <div className="bg-light-field"></div>
      <div className="bg-noise-layer"></div>

      {(mode === 'dynamic' || mode === 'ambient') && !prefersReducedMotion && (
        <div className="bg-particle-field"></div>
      )}

      {mode === 'analytical' && <div className="bg-grid-layer"></div>}
      {mode === 'depth' && <div className="bg-depth-layer"></div>}
    </div>
  );
};

export default BackgroundEngine;
