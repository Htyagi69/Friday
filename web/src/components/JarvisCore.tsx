
import { useEffect, useRef } from "react";

type Props = {
  listening: boolean;
  micLevel?: number;
  aiLevel?: number;
};

type Particle = {
  angle: number;
  dist: number;
  size: number;
  speed: number;
};

export default function JarvisCore({
  listening,
  micLevel = 0,
  aiLevel = 0,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const levelsRef = useRef({ listening, micLevel, aiLevel });

  useEffect(() => {
    levelsRef.current = { listening, micLevel, aiLevel };
  }, [listening, micLevel, aiLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    let animationId = 0;
    let rotationAngle = 0;
    let smoothedVolume = 0;

    const baseRadius = 118;

    const particles: Particle[] = Array.from(
      { length: 60 },
      () => ({
        angle: Math.random() * Math.PI * 2,
        dist: Math.random() * 150 + 100,
        size: Math.random() * 2 + 1,
        speed: (Math.random() - 0.5) * 0.015,
      })
    );

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      const centerX = w / 2;
      const centerY = Math.min(166, h * 0.43);

      const { listening, micLevel, aiLevel } = levelsRef.current;

      const volume = Math.max(
        listening ? micLevel : 0,
        aiLevel
      );

      smoothedVolume += (volume - smoothedVolume) * 0.15;

      const intensity = Math.min(smoothedVolume * 5, 1);

      ctx.clearRect(0, 0, w, h);

      rotationAngle += 0.008 + intensity * 0.03;

      const dynamicRadius = baseRadius + intensity * 45;

      const glowGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        10,
        centerX,
        centerY,
        dynamicRadius * 2
      );

      glowGrad.addColorStop(0, "rgba(0,240,255,.22)");
      glowGrad.addColorStop(0.45, "rgba(0,110,255,.09)");
      glowGrad.addColorStop(1, "rgba(0,0,0,0)");

      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, dynamicRadius * 2, 0, Math.PI * 2);
      ctx.fill();

      // Outer segmented ring
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(rotationAngle);

      ctx.strokeStyle = `rgba(0,210,255,${0.42 + intensity * 0.58})`;
      ctx.lineWidth = 2;

      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          dynamicRadius + 17,
          (i * Math.PI) / 9,
          (i * Math.PI) / 9 + 0.18
        );
        ctx.stroke();
      }

      ctx.restore();

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(-rotationAngle * 1.5);

      ctx.strokeStyle = "rgba(0,180,255,.55)";
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.arc(0, 0, dynamicRadius - 8, 0, Math.PI * 0.78);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        0,
        0,
        dynamicRadius - 8,
        Math.PI,
        Math.PI * 1.78
      );
      ctx.stroke();

      ctx.restore();

      const numPoints = 64;
      const time = performance.now() * 0.005;

      ctx.beginPath();
      ctx.strokeStyle = "#00d8ff";
      ctx.lineWidth = 1.8 + intensity * 2.5;
      ctx.shadowBlur = 13;
      ctx.shadowColor = "#00cfff";

      for (let i = 0; i <= numPoints; i++) {
        const angle = (i / numPoints) * Math.PI * 2;

        const waveOffset = listening
          ? micLevel * 25 +
            Math.sin(angle * 8 + time) * micLevel * 6
          : Math.sin(angle * 8 + time) * 3;

        const radius = dynamicRadius + waveOffset;

        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.closePath();
      ctx.stroke();

      const coreGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        dynamicRadius * 0.5
      );

      coreGrad.addColorStop(0, "#ffffff");
      coreGrad.addColorStop(0.15, "rgba(130,232,255,.95)");
      coreGrad.addColorStop(0.42, "rgba(0,142,255,.65)");
      coreGrad.addColorStop(1, "rgba(0,70,255,0)");

      ctx.shadowBlur = 0;
      ctx.fillStyle = coreGrad;

      ctx.beginPath();
      ctx.arc(
        centerX,
        centerY,
        dynamicRadius * 0.52,
        0,
        Math.PI * 2
      );
      ctx.fill();

      particles.forEach((p) => {
        p.angle += p.speed + intensity * 0.02;

        const distance = p.dist + intensity * 30;

        const px = centerX + Math.cos(p.angle) * distance;
        const py = centerY + Math.sin(p.angle) * distance;

        ctx.fillStyle = `rgba(0,220,255,${0.25 + intensity * 0.7})`;

        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.shadowBlur = 0;

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      observer.disconnect();
    };
  }, []);

return (
  <>
<canvas
  ref={canvasRef}
  id="jarvisCanvas"
  aria-label="Friday animated AI core"
  className="pointer-events-none absolute inset-0 h-full w-full"
/>

    <div className="pointer-events-none absolute left-1/2 top-41.5 h-67.5 w-67.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-400/20 shadow-[0_0_35px_rgba(0,207,255,0.12),inset_0_0_35px_rgba(0,207,255,0.08)]" />
  </>
);
}
