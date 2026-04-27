import { useRef, useEffect, useCallback } from 'react';
import { freqToX } from '../../utils/eqMath';

const PAD = { top: 4, right: 16, bottom: 4, left: 44 };
const MIN_DB = -80;
const MAX_DB = 0;

export default function SpectrumAnalyzer({ getAnalyser, isPlaying }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const analyser = getAnalyser();
    if (!canvas || !analyser || !isPlaying) {
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      animRef.current = requestAnimationFrame(draw);
      return;
    }

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const logicalW = canvas.width / dpr;
    const logicalH = canvas.height / dpr;
    const w = logicalW - PAD.left - PAD.right;
    const h = logicalH - PAD.top - PAD.bottom;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Float32Array(bufferLength);
    analyser.getFloatFrequencyData(dataArray);

    const sampleRate = analyser.context.sampleRate;
    const binFreq = (bin) => (bin * sampleRate) / (bufferLength * 2);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(PAD.left, PAD.top);

    // Build spectrum path
    ctx.beginPath();
    let first = true;
    for (let bin = 1; bin < bufferLength; bin++) {
      const freq = binFreq(bin);
      if (freq < 20 || freq > 20000) continue;
      const x = freqToX(freq, w);
      const dbNorm = (dataArray[bin] - MIN_DB) / (MAX_DB - MIN_DB);
      const y = h - Math.max(0, Math.min(1, dbNorm)) * h;
      if (first) { ctx.moveTo(x, h); ctx.lineTo(x, y); first = false; }
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    // Gradient fill
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(0, 212, 255, 0.25)');
    grad.addColorStop(1, 'rgba(0, 212, 255, 0.03)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    ctx.beginPath();
    first = true;
    for (let bin = 1; bin < bufferLength; bin++) {
      const freq = binFreq(bin);
      if (freq < 20 || freq > 20000) continue;
      const x = freqToX(freq, w);
      const dbNorm = (dataArray[bin] - MIN_DB) / (MAX_DB - MIN_DB);
      const y = h - Math.max(0, Math.min(1, dbNorm)) * h;
      if (first) { ctx.moveTo(x, y); first = false; }
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(0, 212, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
    animRef.current = requestAnimationFrame(draw);
  }, [getAnalyser, isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const container = canvas.parentElement;
    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="absolute inset-0 pointer-events-none">
      <canvas ref={canvasRef} className="w-full h-full" style={{ display: 'block' }} />
    </div>
  );
}
