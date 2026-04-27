import { createContext, useContext, useRef, useState, useCallback, useEffect } from 'react';
import { DEMO_TRACKS } from '../utils/audioGenerators';

const AudioEngineContext = createContext(null);

export function AudioEngineProvider({ children }) {
  const audioCtxRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const eqNodesRef = useRef([]);  // BiquadFilterNodes
  const analyserRef = useRef(null);
  const gainNodeRef = useRef(null);
  const demoBuffersRef = useRef({});

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [volume, setVolumeState] = useState(0.8);
  const [currentSource, setCurrentSource] = useState({ type: 'demo', id: 'pink-noise' });
  const [eqNodes, setEqNodes] = useState([
    { id: '1', frequency: 100, gain: 0, Q: 0.7, type: 'lowshelf' },
    { id: '2', frequency: 1000, gain: 0, Q: 1.0, type: 'peaking' },
    { id: '3', frequency: 10000, gain: 0, Q: 0.7, type: 'highshelf' },
  ]);
  const [bypassEq, setBypassEq] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [currentFileUrl, setCurrentFileUrl] = useState(null);
  const pendingEqNodesRef = useRef(null);

  const ensureContext = useCallback(async () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const buildChain = useCallback((ctx, eqNodeData, bypassState) => {
    // Disconnect old EQ nodes
    eqNodesRef.current.forEach(n => { try { n.disconnect(); } catch {} });

    // Build new BiquadFilterNodes
    const biquads = eqNodeData.map(node => {
      const bq = ctx.createBiquadFilter();
      bq.type = node.type;
      bq.frequency.value = node.frequency;
      bq.gain.value = node.gain;
      bq.Q.value = node.Q;
      return bq;
    });
    eqNodesRef.current = biquads;

    // Analyser
    if (!analyserRef.current) {
      analyserRef.current = ctx.createAnalyser();
      analyserRef.current.fftSize = 2048;
      analyserRef.current.smoothingTimeConstant = 0.8;
    }

    // Gain/volume
    if (!gainNodeRef.current) {
      gainNodeRef.current = ctx.createGain();
    }
    gainNodeRef.current.gain.value = volume;

    // Connect: source → [eq chain if not bypass] → analyser → gain → destination
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.disconnect(); } catch {}

      if (!bypassState && biquads.length > 0) {
        sourceNodeRef.current.connect(biquads[0]);
        for (let i = 0; i < biquads.length - 1; i++) {
          biquads[i].connect(biquads[i + 1]);
        }
        biquads[biquads.length - 1].connect(analyserRef.current);
      } else {
        sourceNodeRef.current.connect(analyserRef.current);
      }
      analyserRef.current.connect(gainNodeRef.current);
      gainNodeRef.current.connect(ctx.destination);
    }
  }, [volume]);

  const playDemoTrack = useCallback(async (trackId, eqNodeData, bypassState) => {
    const ctx = await ensureContext();
    const track = DEMO_TRACKS.find(t => t.id === trackId);
    if (!track) return;

    // Stop current source
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.stop(); } catch {}
      try { sourceNodeRef.current.disconnect(); } catch {}
    }

    // Generate or reuse buffer
    if (!demoBuffersRef.current[trackId]) {
      demoBuffersRef.current[trackId] = track.generator(ctx);
    }
    const buffer = demoBuffersRef.current[trackId];

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    sourceNodeRef.current = source;

    buildChain(ctx, eqNodeData, bypassState);
    source.start(0);
    setIsPlaying(true);
    setIsReady(true);
  }, [ensureContext, buildChain]);

  const playFile = useCallback(async (file, eqNodeData, bypassState) => {
    const ctx = await ensureContext();

    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.stop(); } catch {}
      try { sourceNodeRef.current.disconnect(); } catch {}
    }

    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.loop = true;
    sourceNodeRef.current = source;

    const url = URL.createObjectURL(file);
    setCurrentFileUrl(prev => { if (prev) URL.revokeObjectURL(prev); return url; });

    buildChain(ctx, eqNodeData, bypassState);
    source.start(0);
    setIsPlaying(true);
    setIsReady(true);
  }, [ensureContext, buildChain]);

  const stop = useCallback(() => {
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.stop(); } catch {}
      try { sourceNodeRef.current.disconnect(); } catch {}
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      stop();
    } else {
      if (currentSource.type === 'demo') {
        await playDemoTrack(currentSource.id, eqNodes, bypassEq);
      }
    }
  }, [isPlaying, stop, currentSource, playDemoTrack, eqNodes, bypassEq]);

  const updateEqNodes = useCallback((newNodes) => {
    setEqNodes(newNodes);
    if (!audioCtxRef.current || !isPlaying) return;
    const ctx = audioCtxRef.current;

    // Update existing BiquadFilterNode params in real-time
    const existing = eqNodesRef.current;
    if (existing.length === newNodes.length) {
      newNodes.forEach((node, i) => {
        existing[i].frequency.setTargetAtTime(node.frequency, ctx.currentTime, 0.01);
        existing[i].gain.setTargetAtTime(node.gain, ctx.currentTime, 0.01);
        existing[i].Q.setTargetAtTime(node.Q, ctx.currentTime, 0.01);
        if (existing[i].type !== node.type) {
          existing[i].type = node.type;
        }
      });
    } else {
      // Node count changed — rebuild chain
      buildChain(ctx, newNodes, bypassEq);
    }
  }, [isPlaying, buildChain, bypassEq]);

  const toggleBypass = useCallback(() => {
    const newBypass = !bypassEq;
    setBypassEq(newBypass);
    if (audioCtxRef.current && isPlaying) {
      buildChain(audioCtxRef.current, eqNodes, newBypass);
    }
  }, [bypassEq, isPlaying, buildChain, eqNodes]);

  const setVolume = useCallback((val) => {
    setVolumeState(val);
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(val, audioCtxRef.current?.currentTime ?? 0, 0.01);
    }
  }, []);

  const switchSource = useCallback(async (source) => {
    setCurrentSource(source);
    if (!isPlaying) return;
    if (source.type === 'demo') {
      await playDemoTrack(source.id, eqNodes, bypassEq);
    }
  }, [isPlaying, playDemoTrack, eqNodes, bypassEq]);

  const loadFile = useCallback(async (file) => {
    setCurrentSource({ type: 'file', name: file.name });
    await playFile(file, eqNodes, bypassEq);
  }, [playFile, eqNodes, bypassEq]);

  const getAnalyser = useCallback(() => analyserRef.current, []);

  const applyPreset = useCallback((presetNodes) => {
    const newNodes = presetNodes.map((n, i) => ({ ...n, id: String(i + 1) }));
    updateEqNodes(newNodes);
  }, [updateEqNodes]);

  useEffect(() => {
    return () => {
      stop();
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  const value = {
    isPlaying,
    isLooping,
    isReady,
    volume,
    currentSource,
    eqNodes,
    bypassEq,
    togglePlay,
    stop,
    switchSource,
    loadFile,
    updateEqNodes,
    toggleBypass,
    setVolume,
    getAnalyser,
    applyPreset,
    audioCtxRef,
    playDemoTrack,
    eqNodesRef,
  };

  return (
    <AudioEngineContext.Provider value={value}>
      {children}
    </AudioEngineContext.Provider>
  );
}

export const useAudioEngine = () => {
  const ctx = useContext(AudioEngineContext);
  if (!ctx) throw new Error('useAudioEngine must be used within AudioEngineProvider');
  return ctx;
};
