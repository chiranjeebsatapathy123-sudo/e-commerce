import React, { useRef, useEffect } from 'react';
import './HolographicCard.css';

const HolographicCard = ({ children, className = '' }) => {
  const cardRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    rafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const mouseX = clientX - rect.left;
      const mouseY = clientY - rect.top;
      const xPct = mouseX / rect.width - 0.5;
      const yPct = mouseY / rect.height - 0.5;

      el.classList.add('is-tilting');
      el.style.setProperty('--rx', `${(yPct * -14).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(xPct * 14).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${((mouseX / rect.width) * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${((mouseY / rect.height) * 100).toFixed(1)}%`);
      el.style.setProperty('--glare-opacity', '1');
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const el = cardRef.current;
    if (!el) return;
    el.classList.remove('is-tilting');
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--glare-opacity', '0');
  };

  return (
    <div
      className={`holographic-container ${className}`}
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="holographic-content">{children}</div>
      <div className="holographic-glare" />
      <div className="holographic-foil" />
    </div>
  );
};

export default HolographicCard;
