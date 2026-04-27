import { useRef, useEffect, useCallback, useState } from 'react';
import {
  xToFreq, gainToY, yToGain,
  clampFreq, clampGain, clampQ,
  GRID_GAINS,
  buildFrequencyArray, combineResponses, magToDb,
  formatFreqFull, FREQ_CURVE_POINTS,
} from '../../utils/eqMath';
import { getBandForFrequency } from '../../data/frequencyBands';

const MAX_GAIN = 18;
const NODE_RADIUS = 9;
const PAD = { top: 16, right: 20, bottom: 36, left: 48 };

// Full frequency range
const ABS_FREQ_MIN = 20;
const ABS_FREQ_MAX = 20000;

const FILTER_TYPE_COLORS = {
  peaking: '#00d4ff',
  lowshelf: '#3b82f6',
  highshelf: '#3b82f6',
  lowpass: '#a855f7',
  highpass: '#a855f7',
};

// Freq grid marks that will be shown depending on zoom level
const ALL_GRID_FREQS = [20, 30, 50, 70, 100, 150, 200, 300, 500, 700, 1000, 1500, 2000, 3000, 5000, 7000, 10000, 15000, 20000];

const FREQ_ARRAY = buildFrequencyArray();

// Convert frequency to x position given a view range
function freqToXView(freq, width, viewMin, viewMax) {
  const logMin = Math.log10(viewMin);
  const logMax = Math.log10(viewMax);
  return ((Math.log10(freq) - logMin) / (logMax - logMin)) * width;
}

// Convert x position to frequency given a view range
function xToFreqView(x, width, viewMin, viewMax) {
  const logMin = Math.log10(viewMin);
  const logMax = Math.log10(viewMax);
  return Math.pow(10, logMin + (x / width) * (logMax - logMin));
}

function computeCurvePoints(eqNodes, width, height, offlineCtx, viewMin, viewMax) {
  if (!offlineCtx || eqNodes.length === 0) {
    const pts = [];
    for (let i = 0; i < FREQ_CURVE_POINTS; i++) {
      pts.push({ x: (i / (FREQ_CURVE_POINTS - 1)) * width, y: height / 2 });
    }
    return pts;
  }

  const magArrays = eqNodes.map(node => {
    const filter = offlineCtx.createBiquadFilter();
    filter.type = node.type;
    filter.frequency.value = node.frequency;
    filter.gain.value = node.gain;
    filter.Q.value = node.Q;
    const magResponse = new Float32Array(FREQ_CURVE_POINTS);
    const phaseResponse = new Float32Array(FREQ_CURVE_POINTS);
    filter.getFrequencyResponse(FREQ_ARRAY, magResponse, phaseResponse);
    return magResponse;
  });

  const combined = combineResponses(magArrays);

  return combined.map((mag, i) => {
    const db = magToDb(mag);
    return {
      x: freqToXView(FREQ_ARRAY[i], width, viewMin, viewMax),
      y: gainToY(db, height, MAX_GAIN),
    };
  });
}

export default function EQGraph({ eqNodes, onNodesChange, onHoverBand, bypassEq }) {
  const canvasRef = useRef(null);
  const offlineCtxRef = useRef(null);
  const draggingRef = useRef(null);   // { type: 'node', id } | { type: 'pan', startX, startViewMin, startViewMax }
  const [hoveredNode, setHoveredNode] = useState(null);
  const nodesRef = useRef(eqNodes);

  // View state: visible frequency range
  const [view, setView] = useState({ min: ABS_FREQ_MIN, max: ABS_FREQ_MAX });
  const viewRef = useRef({ min: ABS_FREQ_MIN, max: ABS_FREQ_MAX });

  useEffect(() => { nodesRef.current = eqNodes; }, [eqNodes]);
  useEffect(() => { viewRef.current = view; }, [view]);

  useEffect(() => {
    offlineCtxRef.current = new OfflineAudioContext(1, 1, 44100);
  }, []);

  // Returns logical pixel dimensions of the drawing area
  const getCanvasDims = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return { w: 0, h: 0 };
    const dpr = window.devicePixelRatio || 1;
    return {
      w: canvas.width / dpr - PAD.left - PAD.right,
      h: canvas.height / dpr - PAD.top - PAD.bottom,
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const { w, h } = getCanvasDims();
    const { min: viewMin, max: viewMax } = viewRef.current;

    // Clear
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    ctx.fillStyle = '#0d1017';
    ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    // #region agent log
    const _t = ctx.getTransform();
    fetch('http://127.0.0.1:7383/ingest/0e1f46b5-d813-4318-8e92-693569d1e867',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'e5ed60'},body:JSON.stringify({sessionId:'e5ed60',hypothesisId:'H-B-H-C-H-D',location:'EQGraph.jsx:draw',message:'draw called',data:{w,h,canvasW:canvas.width,canvasH:canvas.height,dpr,transform:{a:_t.a,d:_t.d},nodeGains:nodesRef.current.map(n=>({f:n.frequency,g:n.gain})),zeroDbY:gainToY(0,h,MAX_GAIN)},timestamp:Date.now()})}).catch(()=>{});
    // #endregion

    ctx.save();
    ctx.translate(PAD.left, PAD.top);

    // --- dB grid (horizontal lines) ---
    GRID_GAINS.forEach(gain => {
      const y = gainToY(gain, h, MAX_GAIN);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.strokeStyle = gain === 0 ? '#384060' : '#1e2435';
      ctx.lineWidth = gain === 0 ? 1.5 : 1;
      ctx.stroke();

      ctx.fillStyle = gain === 0 ? '#6a7590' : '#3a4468';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${gain > 0 ? '+' : ''}${gain}`, -8, y + 3.5);
    });

    // dB axis label
    ctx.save();
    ctx.translate(-36, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#3a4468';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('dB', 0, 0);
    ctx.restore();

    // --- Frequency grid (vertical lines) ---
    const visibleGridFreqs = ALL_GRID_FREQS.filter(f => f >= viewMin * 0.95 && f <= viewMax * 1.05);

    visibleGridFreqs.forEach(freq => {
      const x = freqToXView(freq, w, viewMin, viewMax);
      if (x < 0 || x > w) return;

      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.strokeStyle = '#1e2435';
      ctx.lineWidth = 1;
      ctx.stroke();

      const label = freq >= 1000 ? `${freq / 1000}k` : `${freq}`;
      ctx.fillStyle = '#3a4468';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, h + 20);
    });

    // Hz axis label
    ctx.fillStyle = '#3a4468';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Hz', w / 2, h + 32);

    // --- EQ curve ---
    if (!bypassEq) {
      const pts = computeCurvePoints(nodesRef.current, w, h, offlineCtxRef.current, viewMin, viewMax);

      if (pts.length > 1) {
        // Filled area under curve
        ctx.beginPath();
        ctx.moveTo(pts[0].x, h / 2);
        pts.forEach(pt => ctx.lineTo(pt.x, pt.y));
        ctx.lineTo(pts[pts.length - 1].x, h / 2);
        ctx.closePath();
        ctx.fillStyle = 'rgba(0, 212, 255, 0.07)';
        ctx.fill();

        // Glow curve line
        ctx.beginPath();
        pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.strokeStyle = '#00d4ff';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#00d4ff';
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // --- EQ nodes ---
      nodesRef.current.forEach(node => {
        const x = freqToXView(node.frequency, w, viewMin, viewMax);
        const y = gainToY(node.gain, h, MAX_GAIN);

        // Don't draw nodes outside the view
        if (x < -NODE_RADIUS || x > w + NODE_RADIUS) return;

        const isHovered = hoveredNode === node.id;
        const color = FILTER_TYPE_COLORS[node.type] || '#00d4ff';

        ctx.beginPath();
        ctx.arc(x, y, NODE_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = isHovered ? color : `${color}25`;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = isHovered ? 2 : 1.5;
        if (isHovered) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 14;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Gain label inside node
        if (isHovered || Math.abs(node.gain) > 0.5) {
          ctx.fillStyle = isHovered ? '#ffffff' : color;
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          const label = node.gain >= 0 ? `+${node.gain.toFixed(1)}` : node.gain.toFixed(1);
          ctx.fillText(label, x, y + 3.5);
        }
      });
    } else {
      // Bypass state
      ctx.beginPath();
      ctx.setLineDash([5, 4]);
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.strokeStyle = '#384060';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#384060';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EQ BYPASSED', w / 2, h / 2 - 12);
    }

    ctx.restore();
  }, [hoveredNode, bypassEq, getCanvasDims]);

  // Resize observer — use setTransform to avoid accumulating scales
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
      // setTransform instead of scale — prevents accumulation on repeated resize events
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // #region agent log
      fetch('http://127.0.0.1:7383/ingest/0e1f46b5-d813-4318-8e92-693569d1e867',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'e5ed60'},body:JSON.stringify({sessionId:'e5ed60',hypothesisId:'H-A-H-B-H-C',location:'EQGraph.jsx:resize',message:'resize fired',data:{containerW:rect.width,containerH:rect.height,canvasW:canvas.width,canvasH:canvas.height,dpr,logicalW:canvas.width/dpr,logicalH:canvas.height/dpr},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      draw();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();
    return () => ro.disconnect();
  }, [draw]);

  useEffect(() => { draw(); }, [eqNodes, bypassEq, hoveredNode, view, draw]);

  // --- Hit testing ---
  const getNodeAtPos = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left - PAD.left;
    const my = clientY - rect.top - PAD.top;
    const { w, h } = getCanvasDims();
    const { min: viewMin, max: viewMax } = viewRef.current;

    let closest = null;
    let minDist = NODE_RADIUS * 2.5;
    nodesRef.current.forEach(node => {
      const nx = freqToXView(node.frequency, w, viewMin, viewMax);
      const ny = gainToY(node.gain, h, MAX_GAIN);
      const dist = Math.sqrt((mx - nx) ** 2 + (my - ny) ** 2);
      if (dist < minDist) { minDist = dist; closest = node; }
    });
    return closest;
  }, [getCanvasDims]);

  const getPosInGraph = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return { x: clientX - rect.left - PAD.left, y: clientY - rect.top - PAD.top };
  }, []);

  // --- Mouse / wheel handlers ---
  const handleMouseDown = useCallback((e) => {
    const node = getNodeAtPos(e.clientX, e.clientY);
    if (node) {
      draggingRef.current = { type: 'node', id: node.id };
      e.preventDefault();
    } else {
      // Start panning
      draggingRef.current = {
        type: 'pan',
        startX: e.clientX,
        startViewMin: viewRef.current.min,
        startViewMax: viewRef.current.max,
      };
    }
  }, [getNodeAtPos]);

  const handleMouseMove = useCallback((e) => {
    const drag = draggingRef.current;

    if (drag?.type === 'node') {
      const { w, h } = getCanvasDims();
      const { x, y } = getPosInGraph(e.clientX, e.clientY);
      const { min: viewMin, max: viewMax } = viewRef.current;
      const freq = clampFreq(xToFreqView(x, w, viewMin, viewMax));
      const gain = clampGain(yToGain(y, h, MAX_GAIN));

      const updated = nodesRef.current.map(n =>
        n.id === drag.id
          ? { ...n, frequency: Math.round(freq), gain: Math.round(gain * 10) / 10 }
          : n
      );
      onNodesChange(updated);

      const band = getBandForFrequency(freq);
      if (onHoverBand) onHoverBand(band, { frequency: Math.round(freq), gain: Math.round(gain * 10) / 10 });

    } else if (drag?.type === 'pan') {
      const { w } = getCanvasDims();
      const dx = e.clientX - drag.startX;
      const logMin = Math.log10(drag.startViewMin);
      const logMax = Math.log10(drag.startViewMax);
      const logRange = logMax - logMin;
      const logDelta = -(dx / w) * logRange;
      let newLogMin = logMin + logDelta;
      let newLogMax = logMax + logDelta;

      // Clamp to absolute range
      const absLogMin = Math.log10(ABS_FREQ_MIN);
      const absLogMax = Math.log10(ABS_FREQ_MAX);
      if (newLogMin < absLogMin) { newLogMax += absLogMin - newLogMin; newLogMin = absLogMin; }
      if (newLogMax > absLogMax) { newLogMin -= newLogMax - absLogMax; newLogMax = absLogMax; }

      setView({ min: Math.pow(10, newLogMin), max: Math.pow(10, newLogMax) });

    } else {
      const node = getNodeAtPos(e.clientX, e.clientY);
      setHoveredNode(node ? node.id : null);
      if (node && onHoverBand) {
        onHoverBand(getBandForFrequency(node.frequency), node);
      } else if (!node && onHoverBand) {
        onHoverBand(null, null);
      }
    }
  }, [getCanvasDims, getPosInGraph, onNodesChange, onHoverBand, getNodeAtPos]);

  const handleMouseUp = useCallback(() => {
    draggingRef.current = null;
  }, []);

  const handleDoubleClick = useCallback((e) => {
    const existingNode = getNodeAtPos(e.clientX, e.clientY);
    if (existingNode) {
      onNodesChange(nodesRef.current.filter(n => n.id !== existingNode.id));
      return;
    }
    const { w, h } = getCanvasDims();
    const { x, y } = getPosInGraph(e.clientX, e.clientY);
    const { min: viewMin, max: viewMax } = viewRef.current;
    const freq = clampFreq(xToFreqView(x, w, viewMin, viewMax));
    const gain = clampGain(yToGain(y, h, MAX_GAIN));
    onNodesChange([...nodesRef.current, {
      id: Date.now().toString(),
      frequency: Math.round(freq),
      gain: Math.round(gain * 10) / 10,
      Q: 1.0,
      type: 'peaking',
    }]);
  }, [getNodeAtPos, getCanvasDims, getPosInGraph, onNodesChange]);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const node = getNodeAtPos(e.clientX, e.clientY);

    if (node) {
      // Scroll on node → adjust Q
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      const newQ = clampQ(node.Q + delta * node.Q);
      onNodesChange(nodesRef.current.map(n =>
        n.id === node.id ? { ...n, Q: Math.round(newQ * 100) / 100 } : n
      ));
    } else {
      // Scroll on empty area → zoom frequency range, centered on cursor
      const { w } = getCanvasDims();
      const { x } = getPosInGraph(e.clientX, e.clientY);
      const { min: viewMin, max: viewMax } = viewRef.current;

      const logMin = Math.log10(viewMin);
      const logMax = Math.log10(viewMax);
      const logRange = logMax - logMin;

      // Cursor position as fraction of view
      const frac = Math.max(0, Math.min(1, x / w));
      const logCursor = logMin + frac * logRange;

      // Zoom factor: scroll up = zoom in (smaller range), scroll down = zoom out
      const zoomFactor = e.deltaY > 0 ? 1.15 : (1 / 1.15);
      let newLogRange = logRange * zoomFactor;

      // Clamp zoom range: min ~0.5 octave span, max = full 20–20kHz range
      const absLogMin = Math.log10(ABS_FREQ_MIN);
      const absLogMax = Math.log10(ABS_FREQ_MAX);
      const maxLogRange = absLogMax - absLogMin;
      newLogRange = Math.max(0.4, Math.min(maxLogRange, newLogRange));

      // Keep cursor frequency stationary
      let newLogMin = logCursor - frac * newLogRange;
      let newLogMax = logCursor + (1 - frac) * newLogRange;

      // Clamp to absolute bounds
      if (newLogMin < absLogMin) { newLogMax += absLogMin - newLogMin; newLogMin = absLogMin; }
      if (newLogMax > absLogMax) { newLogMin -= newLogMax - absLogMax; newLogMax = absLogMax; }
      newLogMin = Math.max(absLogMin, newLogMin);
      newLogMax = Math.min(absLogMax, newLogMax);

      setView({ min: Math.pow(10, newLogMin), max: Math.pow(10, newLogMax) });
    }
  }, [getNodeAtPos, getCanvasDims, getPosInGraph, onNodesChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, [handleMouseMove, handleMouseUp, handleWheel]);

  const isZoomed = view.min > ABS_FREQ_MIN * 1.05 || view.max < ABS_FREQ_MAX * 0.95;

  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden border border-[#1a1f2e] bg-[#0d1017]">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ display: 'block', cursor: draggingRef.current?.type === 'pan' ? 'grabbing' : 'crosshair' }}
        onMouseDown={handleMouseDown}
        onDoubleClick={handleDoubleClick}
      />

      {/* Reset zoom button */}
      {isZoomed && (
        <button
          onClick={() => setView({ min: ABS_FREQ_MIN, max: ABS_FREQ_MAX })}
          className="absolute top-2 right-2 px-2 py-1 rounded text-[10px] font-medium bg-[#1a1e2a] border border-[#3a4060] text-[#00d4ff] hover:bg-[#00d4ff]/10 transition-colors"
        >
          Reset zoom
        </button>
      )}

      {/* Zoom range indicator */}
      {isZoomed && (
        <div className="absolute top-2 left-14 text-[10px] font-mono text-[#3a4468] pointer-events-none">
          {formatFreqFull(view.min)} – {formatFreqFull(view.max)}
        </div>
      )}

      <div className="absolute bottom-1 right-2 text-[10px] text-[#2a3045] select-none pointer-events-none">
        drag nodes · scroll empty = zoom · drag empty = pan · scroll node = Q · dbl-click = add/remove
      </div>
    </div>
  );
}
