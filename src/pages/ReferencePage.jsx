import { useState } from 'react';
import { Map, Target, Music } from 'lucide-react';
import SpectrumMap from '../components/reference/SpectrumMap';
import SemanticTargets from '../components/reference/SemanticTargets';
import InstrumentCards from '../components/reference/InstrumentCards';

const TABS = [
  { id: 'spectrum', label: 'Spectrum Map', icon: Map },
  { id: 'targets', label: 'Semantic Targets', icon: Target },
  { id: 'instruments', label: 'Instrument Profiles', icon: Music },
];

export default function ReferencePage() {
  const [tab, setTab] = useState('spectrum');

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Tab bar */}
      <div className="flex gap-1 p-1 bg-[#12151e] border border-[#2a2f42] rounded-xl mb-6">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === id
                ? 'bg-[#1a1e2a] border border-[#2a2f42] text-white shadow-sm'
                : 'text-[#7a8499] hover:text-white'
            }`}
          >
            <Icon size={14} />
            <span className="hidden sm:block">{label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'spectrum' && <SpectrumMap />}
      {tab === 'targets' && <SemanticTargets />}
      {tab === 'instruments' && <InstrumentCards />}
    </div>
  );
}
