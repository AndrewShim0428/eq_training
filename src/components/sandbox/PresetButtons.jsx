import { Minus, Wind, Mic, Filter, Activity, VolumeX, Zap, Mic2 } from 'lucide-react';
import { EQ_PRESETS } from '../../data/presets';

const ICON_MAP = {
  minus: Minus,
  wind: Wind,
  mic: Mic,
  filter: Filter,
  activity: Activity,
  'volume-x': VolumeX,
  zap: Zap,
  'mic-2': Mic2,
};

export default function PresetButtons({ onApply, activePresetId }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {EQ_PRESETS.map(preset => {
        const Icon = ICON_MAP[preset.icon] || Minus;
        const isActive = activePresetId === preset.id;
        return (
          <button
            key={preset.id}
            onClick={() => onApply(preset)}
            title={preset.description}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition-all border ${
              isActive
                ? 'bg-[#00d4ff]/15 border-[#00d4ff]/40 text-[#00d4ff]'
                : 'bg-[#1a1e2a] border-[#2a2f42] text-[#7a8499] hover:border-[#3a4060] hover:text-white'
            }`}
          >
            <Icon size={11} />
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}
