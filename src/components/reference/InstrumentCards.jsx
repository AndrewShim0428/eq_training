import { useState } from 'react';
import { INSTRUMENT_PROFILES } from '../../data/instrumentProfiles';
import { SEMANTIC_TARGETS } from '../../data/semanticTargets';
import { FREQUENCY_BANDS } from '../../data/frequencyBands';

const ZONE_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#00d4ff'];

export default function InstrumentCards() {
  const [activeInstrument, setActiveInstrument] = useState(null);

  const getBand = (freqMin) => {
    return FREQUENCY_BANDS.find(b => freqMin >= b.freqMin && freqMin < b.freqMax) || FREQUENCY_BANDS[0];
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-white">Instrument Frequency Profiles</h2>
        <p className="text-[#7a8499] text-sm mt-1">
          See which frequencies matter most for each instrument or source type.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
        {INSTRUMENT_PROFILES.map(instrument => (
          <button
            key={instrument.id}
            onClick={() => setActiveInstrument(activeInstrument?.id === instrument.id ? null : instrument)}
            className={`text-left p-3 rounded-xl border transition-all ${
              activeInstrument?.id === instrument.id
                ? 'bg-[#00d4ff]/10 border-[#00d4ff]/30'
                : 'bg-[#1a1e2a] border-[#2a2f42] hover:border-[#3a4060]'
            }`}
          >
            <span className="text-xl">{instrument.emoji}</span>
            <p className={`text-sm font-medium mt-1.5 ${
              activeInstrument?.id === instrument.id ? 'text-[#00d4ff]' : 'text-white'
            }`}>
              {instrument.name}
            </p>
          </button>
        ))}
      </div>

      {activeInstrument && (
        <div className="rounded-xl border border-[#2a2f42] overflow-hidden">
          <div className="p-4 bg-[#0f1219] border-b border-[#2a2f42]">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{activeInstrument.emoji}</span>
              <div>
                <h3 className="text-base font-bold text-white">{activeInstrument.name}</h3>
                <p className="text-[#7a8499] text-xs mt-0.5">{activeInstrument.description}</p>
              </div>
            </div>
          </div>

          {/* Frequency zones */}
          <div className="p-4">
            <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-3">Frequency Zones</p>
            <div className="space-y-2">
              {activeInstrument.zones.map((zone, i) => {
                const color = ZONE_COLORS[i % ZONE_COLORS.length];
                return (
                  <div key={i} className="flex gap-3 items-start">
                    <div className="shrink-0 mt-1 flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                      <span className="text-[10px] font-mono text-[#4a5468] w-20">
                        {zone.freqMin >= 1000 ? `${zone.freqMin / 1000}k` : zone.freqMin}–
                        {zone.freqMax >= 1000 ? `${zone.freqMax / 1000}k` : zone.freqMax}Hz
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-medium" style={{ color }}>{zone.label}</p>
                      <p className="text-[#7a8499] text-xs mt-0.5 leading-relaxed">{zone.character}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mini spectrum visualization */}
          <div className="px-4 pb-4">
            <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-2">Zone Map</p>
            <div className="relative h-6 bg-[#0b0d12] rounded overflow-hidden border border-[#2a2f42]">
              {activeInstrument.zones.map((zone, i) => {
                const MIN_LOG = Math.log10(20);
                const MAX_LOG = Math.log10(20000);
                const left = ((Math.log10(zone.freqMin) - MIN_LOG) / (MAX_LOG - MIN_LOG)) * 100;
                const right = ((Math.log10(zone.freqMax) - MIN_LOG) / (MAX_LOG - MIN_LOG)) * 100;
                const color = ZONE_COLORS[i % ZONE_COLORS.length];
                return (
                  <div
                    key={i}
                    className="absolute top-0 bottom-0 opacity-60 hover:opacity-90 transition-opacity"
                    style={{
                      left: `${left}%`,
                      width: `${right - left}%`,
                      backgroundColor: color,
                    }}
                    title={zone.label}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[9px] text-[#2a3045] mt-1 font-mono">
              {[20, 100, 500, '1k', '5k', '10k', '20k'].map(f => (
                <span key={f}>{f}</span>
              ))}
            </div>
          </div>

          {/* Related semantic targets */}
          {activeInstrument.targetIds?.length > 0 && (
            <div className="px-4 pb-4 border-t border-[#2a2f42] pt-4">
              <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-2">Relevant EQ Goals</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeInstrument.targetIds
                  .map(id => SEMANTIC_TARGETS.find(t => t.id === id))
                  .filter(Boolean)
                  .map(target => (
                    <div key={target.id} className="p-2.5 rounded-lg bg-[#1a1e2a] border border-[#2a2f42]">
                      <p className="text-[#00d4ff] text-xs font-medium">{target.goal}</p>
                      <p className="text-[#4a5468] text-[10px] mt-0.5 leading-relaxed">{target.description}</p>
                    </div>
                  ))
                }
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
