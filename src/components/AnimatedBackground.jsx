import { useEffect, useRef, useState } from 'react';

/**
 * Full-screen fixed animated command-center canvas background (z-index: -1).
 * Features drifting dark-blue network nodes, subtle connection lines, and a gentle radar pulse.
 * Automatically pauses when tab is hidden and falls back to a static gradient under prefers-reduced-motion.
 */
export function AnimatedBackground() {
  const canvasRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animationFrameId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let particles = [];
    let radarRadius = 0;

    const buildParticles = () => {
      const area = width * height;
      const count = Math.min(68, Math.max(18, Math.floor(area / 28000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        radius: 1.2 + Math.random() * 1.6,
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles();
    };

    resize();
    window.addEventListener('resize', resize);

    const maxDist = 155;

    const renderFrame = () => {
      if (document.hidden) return;

      ctx.clearRect(0, 0, width, height);

      // Subtle base radial atmosphere
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.2,
        40,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      bgGrad.addColorStop(0, 'rgba(17, 29, 54, 0.42)');
      bgGrad.addColorStop(1, 'rgba(5, 8, 15, 0.96)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle expanding radar pulse centered in viewport
      const maxRadar = Math.max(width, height) * 0.65;
      radarRadius = (radarRadius + 0.55) % maxRadar;
      const radarAlpha = Math.max(0, 1 - radarRadius / maxRadar) * 0.08;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.42, radarRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(59, 130, 246, ${radarAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Update & draw nodes
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.34)';
        ctx.fill();

        // Connect neighboring nodes
        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.14;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(59, 130, 246, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(renderFrame);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      } else if (!animationFrameId) {
        animationFrameId = requestAnimationFrame(renderFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    if (!document.hidden) {
      animationFrameId = requestAnimationFrame(renderFrame);
    }

    return () => {
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, rgba(30, 58, 138, 0.22) 0%, #05080F 72%)',
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none"
    />
  );
}
