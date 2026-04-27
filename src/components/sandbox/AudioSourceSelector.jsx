import { useRef } from 'react';
import { Upload, Radio } from 'lucide-react';
import { DEMO_TRACKS } from '../../utils/audioGenerators';

export default function AudioSourceSelector({ currentSource, onSelectDemo, onLoadFile }) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) onLoadFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('audio/')) onLoadFile(file);
  };

  return (
    <div className="space-y-3">
      {/* Demo tracks */}
      <div>
        <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-2">Demo Tracks</p>
        <div className="grid grid-cols-2 gap-1.5">
          {DEMO_TRACKS.map(track => {
            const isActive = currentSource.type === 'demo' && currentSource.id === track.id;
            return (
              <button
                key={track.id}
                onClick={() => onSelectDemo(track.id)}
                title={track.description}
                className={`text-left px-2.5 py-2 rounded-md border text-xs transition-all ${
                  isActive
                    ? 'bg-[#00d4ff]/10 border-[#00d4ff]/30 text-[#00d4ff]'
                    : 'bg-[#1a1e2a] border-[#2a2f42] text-[#7a8499] hover:border-[#3a4060] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Radio size={10} className={isActive ? 'text-[#00d4ff]' : 'text-[#4a5468]'} />
                  <span className="font-medium">{track.label}</span>
                </div>
                <p className="text-[9px] mt-0.5 leading-tight opacity-70">{track.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* File upload */}
      <div>
        <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-2">Your Audio</p>
        <div
          onDrop={handleDrop}
          onDragOver={e => e.preventDefault()}
          onClick={() => fileInputRef.current?.click()}
          className={`relative flex flex-col items-center justify-center gap-1.5 py-3 rounded-md border-2 border-dashed cursor-pointer transition-all ${
            currentSource.type === 'file'
              ? 'border-[#00d4ff]/40 bg-[#00d4ff]/5'
              : 'border-[#2a2f42] hover:border-[#3a4060] hover:bg-[#1a1e2a]'
          }`}
        >
          <Upload size={14} className={currentSource.type === 'file' ? 'text-[#00d4ff]' : 'text-[#4a5468]'} />
          {currentSource.type === 'file' ? (
            <span className="text-[10px] text-[#00d4ff] font-medium truncate max-w-full px-2">{currentSource.name}</span>
          ) : (
            <span className="text-[10px] text-[#4a5468]">Drop audio file or click</span>
          )}
          <span className="text-[9px] text-[#2a3045]">MP3, WAV, FLAC, AAC</span>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>
    </div>
  );
}
