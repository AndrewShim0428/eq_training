import { useState } from 'react';
import { FREQUENCY_BANDS } from '../../data/frequencyBands';
import { ChevronDown, ChevronUp } from 'lucide-react';

export default function SpectrumMap() {
  const [activeBand, setActiveBand] = useState(null);

  const handleClick = (band) => {
    setActiveBand(activeBand?.id === band.id ? null : band);
  };

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-lg font-bold text-white">Frequency Spectrum Map</h2>
        <p className="text-[#7a8499] text-sm mt-1">
          Click any band to learn what lives there and how EQ changes it.
        </p>
      </div>

      {/* Visual spectrum bar */}
      <div className="flex rounded-lg overflow-hidden border border-[#2a2f42] h-10">
        {FREQUENCY_BANDS.map(band => (
          <button
            key={band.id}
            onClick={() => handleClick(band)}
            title={band.name}
            className="flex-1 transition-all relative group"
            style={{
              backgroundColor: activeBand?.id === band.id ? `${band.color}40` : band.colorDim,
              borderRight: `1px solid ${band.color}30`,
            }}
          >
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ backgroundColor: `${band.color}25` }}
            />
            <span
              className="absolute inset-0 flex items-center justify-center text-[9px] font-bold uppercase tracking-wide"
              style={{ color: activeBand?.id === band.id ? band.color : `${band.color}80` }}
            >
              <span className="hidden sm:block">{band.shortName}</span>
            </span>
            {activeBand?.id === band.id && (
              <div
                className="absolute bottom-0 left-0 right-0 h-0.5"
                style={{ backgroundColor: band.color }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Band detail card */}
      {activeBand ? (
        <div
          className="rounded-xl border p-5 transition-all"
          style={{ borderColor: `${activeBand.color}30`, backgroundColor: activeBand.colorDim }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-lg font-bold" style={{ color: activeBand.color }}>
                  {activeBand.name}
                </h3>
                <span className="text-xs font-mono text-[#7a8499] px-2 py-0.5 bg-[#0b0d12]/60 rounded">
                  {activeBand.freqMin}–{activeBand.freqMax >= 1000 ? `${activeBand.freqMax / 1000}k` : activeBand.freqMax}Hz
                </span>
              </div>
              <p className="text-[#e2e8f0] text-sm leading-relaxed">{activeBand.character}</p>
            </div>
            <button onClick={() => setActiveBand(null)} className="text-[#4a5468] hover:text-white shrink-0 mt-1">
              <ChevronUp size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            {/* Boost effect */}
            <div className="bg-[#0b0d12]/40 rounded-lg p-3">
              <p className="text-xs font-semibold text-[#22c55e] mb-1.5">↑ Boosting this range</p>
              <p className="text-[#7a8499] text-sm leading-relaxed">{activeBand.boostEffect}</p>
            </div>
            {/* Cut effect */}
            <div className="bg-[#0b0d12]/40 rounded-lg p-3">
              <p className="text-xs font-semibold text-[#ef4444] mb-1.5">↓ Cutting this range</p>
              <p className="text-[#7a8499] text-sm leading-relaxed">{activeBand.cutEffect}</p>
            </div>
          </div>

          {/* Instruments */}
          <div className="mt-4">
            <p className="text-xs font-semibold text-[#4a5468] uppercase tracking-wider mb-2">What lives here</p>
            <div className="flex flex-wrap gap-1.5">
              {activeBand.instruments.map(inst => (
                <span
                  key={inst}
                  className="text-xs px-2.5 py-1 rounded-full border"
                  style={{ color: activeBand.color, borderColor: `${activeBand.color}30`, backgroundColor: `${activeBand.color}10` }}
                >
                  {inst}
                </span>
              ))}
            </div>
          </div>

          {/* Analogy */}
          <div className="mt-4 bg-[#0b0d12]/40 rounded-lg p-3 border border-[#2a2f42]/50">
            <p className="text-xs font-semibold text-[#4a5468] uppercase tracking-wider mb-1.5">Real-world context</p>
            <p className="text-[#7a8499] text-sm leading-relaxed">{activeBand.analogy}</p>
          </div>

          {/* EQ tips */}
          <div className="mt-4">
            <p className="text-xs font-semibold text-[#4a5468] uppercase tracking-wider mb-2">EQ tips</p>
            <ul className="space-y-1">
              {activeBand.eqTips.map((tip, i) => (
                <li key={i} className="flex gap-2 text-sm text-[#7a8499]">
                  <span style={{ color: activeBand.color }} className="shrink-0 mt-0.5">•</span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#2a2f42] p-6 text-center">
          <p className="text-[#4a5468] text-sm">Click any band above to expand its details</p>
          <div className="flex justify-center gap-3 mt-4 flex-wrap">
            {FREQUENCY_BANDS.map(band => (
              <button
                key={band.id}
                onClick={() => handleClick(band)}
                className="text-xs px-2.5 py-1 rounded-full border transition-all hover:opacity-100"
                style={{
                  color: band.color,
                  borderColor: `${band.color}30`,
                  backgroundColor: band.colorDim,
                  opacity: 0.7,
                }}
              >
                {band.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
