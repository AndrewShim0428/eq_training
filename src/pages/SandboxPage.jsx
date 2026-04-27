import { useState, useCallback } from 'react';
import { Play, Pause, ToggleLeft, ToggleRight, RotateCcw, Plus, Minus, Volume2 } from 'lucide-react';
import { useAudioEngine } from '../context/AudioEngineContext';
import EQGraph from '../components/sandbox/EQGraph';
import SpectrumAnalyzer from '../components/sandbox/SpectrumAnalyzer';
import GuidancePanel from '../components/sandbox/GuidancePanel';
import PresetButtons from '../components/sandbox/PresetButtons';
import AudioSourceSelector from '../components/sandbox/AudioSourceSelector';
import { EQ_PRESETS, DEFAULT_NODES } from '../data/presets';
import { formatFreqFull } from '../utils/eqMath';

const FILTER_TYPES = ['peaking', 'lowshelf', 'highshelf', 'lowpass', 'highpass'];

export default function SandboxPage() {
  const {
    isPlaying, togglePlay, currentSource, switchSource, loadFile,
    eqNodes, updateEqNodes, bypassEq, toggleBypass, getAnalyser,
    volume, setVolume, applyPreset,
  } = useAudioEngine();

  const [hoveredBand, setHoveredBand] = useState(null);
  const [hoveredNodeInfo, setHoveredNodeInfo] = useState(null);
  const [activePreset, setActivePreset] = useState(null);
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  const handleHoverBand = useCallback((band, nodeInfo) => {
    setHoveredBand(band);
    setHoveredNodeInfo(nodeInfo);
  }, []);

  const handleNodesChange = useCallback((nodes) => {
    updateEqNodes(nodes);
    setActivePreset(null);
  }, [updateEqNodes]);

  const handlePreset = (preset) => {
    applyPreset(preset.nodes);
    setActivePreset(preset.id);
  };

  const handleSelectDemo = async (trackId) => {
    await switchSource({ type: 'demo', id: trackId });
    if (!isPlaying) {
      // Auto-play on source switch
      const { playDemoTrack, eqNodes: nodes, bypassEq: bypass } = useAudioEngine();
    }
  };

  const handleLoadFile = (file) => {
    loadFile(file);
  };

  const selectedNode = eqNodes.find(n => n.id === selectedNodeId);

  const updateSelectedNode = (field, value) => {
    updateEqNodes(eqNodes.map(n =>
      n.id === selectedNodeId ? { ...n, [field]: value } : n
    ));
    setActivePreset(null);
  };

  const addNode = () => {
    const id = Date.now().toString();
    updateEqNodes([...eqNodes, { id, frequency: 1000, gain: 0, Q: 1.0, type: 'peaking' }]);
    setSelectedNodeId(id);
    setActivePreset(null);
  };

  const removeNode = (id) => {
    updateEqNodes(eqNodes.filter(n => n.id !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
    setActivePreset(null);
  };

  return (
    <div className="h-[calc(100vh-56px)] flex flex-col">
      {/* Top toolbar */}
      <div className="flex items-center gap-3 px-4 py-2 border-b border-[#1a1f2e] bg-[#0f1219] shrink-0">
        {/* Play/Stop */}
        <button
          onClick={togglePlay}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
            isPlaying
              ? 'bg-[#ef4444]/10 border border-[#ef4444]/30 text-[#ef4444] hover:bg-[#ef4444]/15'
              : 'bg-[#22c55e]/10 border border-[#22c55e]/30 text-[#22c55e] hover:bg-[#22c55e]/15'
          }`}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          {isPlaying ? 'Stop' : 'Play'}
        </button>

        {/* Volume */}
        <div className="flex items-center gap-2">
          <Volume2 size={13} className="text-[#4a5468]" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={e => setVolume(Number(e.target.value))}
            className="w-20 accent-[#00d4ff] h-1"
          />
        </div>

        <div className="h-5 w-px bg-[#2a2f42]" />

        {/* Bypass */}
        <button
          onClick={toggleBypass}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition-all border ${
            bypassEq
              ? 'bg-[#f59e0b]/10 border-[#f59e0b]/30 text-[#f59e0b]'
              : 'bg-[#1a1e2a] border-[#2a2f42] text-[#7a8499] hover:text-white'
          }`}
        >
          {bypassEq ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
          {bypassEq ? 'EQ Bypassed' : 'EQ Active'}
        </button>

        {/* Reset */}
        <button
          onClick={() => { updateEqNodes(DEFAULT_NODES); setActivePreset('flat'); }}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs bg-[#1a1e2a] border border-[#2a2f42] text-[#7a8499] hover:text-white transition-all"
        >
          <RotateCcw size={12} />
          Reset
        </button>

        <div className="h-5 w-px bg-[#2a2f42]" />

        {/* Presets */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[10px] text-[#4a5468] uppercase tracking-wide shrink-0">Presets:</span>
          <PresetButtons onApply={handlePreset} activePresetId={activePreset} />
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left sidebar: source + node list */}
        <div className="w-52 shrink-0 border-r border-[#1a1f2e] bg-[#0f1219] flex flex-col overflow-y-auto">
          <div className="p-3 border-b border-[#1a1f2e]">
            <AudioSourceSelector
              currentSource={currentSource}
              onSelectDemo={(id) => switchSource({ type: 'demo', id })}
              onLoadFile={handleLoadFile}
            />
          </div>

          {/* Node list */}
          <div className="p-3 flex-1">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider">EQ Nodes</p>
              <button
                onClick={addNode}
                className="w-5 h-5 flex items-center justify-center rounded bg-[#1a1e2a] border border-[#2a2f42] text-[#7a8499] hover:text-white transition-colors"
              >
                <Plus size={10} />
              </button>
            </div>
            <div className="space-y-1">
              {eqNodes.map((node, i) => (
                <button
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id === selectedNodeId ? null : node.id)}
                  className={`w-full text-left px-2 py-1.5 rounded-md border text-xs transition-all flex items-center justify-between ${
                    selectedNodeId === node.id
                      ? 'bg-[#00d4ff]/10 border-[#00d4ff]/30 text-[#00d4ff]'
                      : 'bg-[#1a1e2a] border-[#2a2f42] text-[#7a8499] hover:border-[#3a4060] hover:text-white'
                  }`}
                >
                  <div>
                    <span className="font-mono">{formatFreqFull(node.frequency)}</span>
                    <span className="ml-1.5 opacity-60">
                      {node.gain >= 0 ? '+' : ''}{node.gain.toFixed(1)}dB
                    </span>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); removeNode(node.id); }}
                    className="opacity-0 hover:opacity-100 group-hover:opacity-100 text-[#ef4444]/60 hover:text-[#ef4444] transition-all ml-1"
                    onMouseOver={e => e.currentTarget.style.opacity = '1'}
                    onMouseOut={e => e.currentTarget.style.opacity = '0'}
                  >
                    <Minus size={9} />
                  </button>
                </button>
              ))}
              {eqNodes.length === 0 && (
                <p className="text-[#2a3045] text-[10px] text-center py-3">
                  No nodes. Double-click the graph or click + to add.
                </p>
              )}
            </div>

            {/* Selected node detail editor */}
            {selectedNode && (
              <div className="mt-3 p-2.5 rounded-lg bg-[#1a1e2a] border border-[#2a2f42] space-y-2">
                <p className="text-[10px] font-semibold text-[#00d4ff] uppercase tracking-wide">
                  Edit Node
                </p>
                {/* Filter type */}
                <div>
                  <label className="text-[9px] text-[#4a5468] uppercase">Type</label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {FILTER_TYPES.map(t => (
                      <button
                        key={t}
                        onClick={() => updateSelectedNode('type', t)}
                        className={`px-1.5 py-0.5 rounded text-[9px] border transition-all ${
                          selectedNode.type === t
                            ? 'bg-[#00d4ff]/15 border-[#00d4ff]/40 text-[#00d4ff]'
                            : 'border-[#2a2f42] text-[#4a5468] hover:text-white'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Frequency */}
                <div>
                  <div className="flex justify-between">
                    <label className="text-[9px] text-[#4a5468] uppercase">Freq</label>
                    <span className="text-[9px] font-mono text-[#7a8499]">{formatFreqFull(selectedNode.frequency)}</span>
                  </div>
                  <input type="range" min={20} max={20000} step={1}
                    value={selectedNode.frequency}
                    onChange={e => updateSelectedNode('frequency', Number(e.target.value))}
                    className="w-full accent-[#00d4ff] h-1 mt-1"
                  />
                </div>

                {/* Gain */}
                {!['lowpass', 'highpass'].includes(selectedNode.type) && (
                  <div>
                    <div className="flex justify-between">
                      <label className="text-[9px] text-[#4a5468] uppercase">Gain</label>
                      <span className="text-[9px] font-mono text-[#7a8499]">
                        {selectedNode.gain >= 0 ? '+' : ''}{selectedNode.gain.toFixed(1)} dB
                      </span>
                    </div>
                    <input type="range" min={-18} max={18} step={0.1}
                      value={selectedNode.gain}
                      onChange={e => updateSelectedNode('gain', Number(e.target.value))}
                      className="w-full accent-[#00d4ff] h-1 mt-1"
                    />
                  </div>
                )}

                {/* Q */}
                {['peaking', 'lowshelf', 'highshelf'].includes(selectedNode.type) && (
                  <div>
                    <div className="flex justify-between">
                      <label className="text-[9px] text-[#4a5468] uppercase">Q</label>
                      <span className="text-[9px] font-mono text-[#7a8499]">{selectedNode.Q.toFixed(2)}</span>
                    </div>
                    <input type="range" min={0.1} max={10} step={0.01}
                      value={selectedNode.Q}
                      onChange={e => updateSelectedNode('Q', Number(e.target.value))}
                      className="w-full accent-[#00d4ff] h-1 mt-1"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center: EQ graph + analyzer */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 relative min-h-0 p-3">
            <div className="relative w-full h-full">
              <SpectrumAnalyzer getAnalyser={getAnalyser} isPlaying={isPlaying} />
              <EQGraph
                eqNodes={eqNodes}
                onNodesChange={handleNodesChange}
                onHoverBand={handleHoverBand}
                bypassEq={bypassEq}
              />
            </div>
          </div>

          {/* Current source indicator */}
          <div className="px-4 pb-2 shrink-0">
            <div className="flex items-center gap-2 text-[10px] text-[#4a5468]">
              <div className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-[#22c55e] animate-pulse' : 'bg-[#2a3045]'}`} />
              {currentSource.type === 'demo'
                ? `Demo: ${currentSource.id.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}`
                : `File: ${currentSource.name || 'Unknown'}`
              }
              {bypassEq && <span className="text-[#f59e0b] ml-2">— EQ bypassed</span>}
            </div>
          </div>
        </div>

        {/* Right sidebar: guidance */}
        <div className="w-56 shrink-0 border-l border-[#1a1f2e] bg-[#0f1219] overflow-hidden">
          <div className="px-3 pt-3 pb-2 border-b border-[#1a1f2e]">
            <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider">Guidance</p>
          </div>
          <div className="h-[calc(100%-36px)]">
            <GuidancePanel band={hoveredBand} nodeInfo={hoveredNodeInfo} />
          </div>
        </div>
      </div>
    </div>
  );
}
