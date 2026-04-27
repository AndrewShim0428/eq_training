import { useState } from 'react';
import { Search, ChevronDown, ChevronUp } from 'lucide-react';
import { SEMANTIC_TARGETS, CATEGORIES, SOURCE_TYPES } from '../../data/semanticTargets';
import { FREQUENCY_BANDS } from '../../data/frequencyBands';
import { formatFreqFull } from '../../utils/eqMath';

export default function SemanticTargets() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [source, setSource] = useState('All');
  const [expanded, setExpanded] = useState(null);

  const filtered = SEMANTIC_TARGETS.filter(t => {
    const matchSearch = t.goal.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === 'All' || t.category === category;
    const matchSource = source === 'All' || t.sources.some(s => s.toLowerCase().includes(source.toLowerCase()));
    return matchSearch && matchCategory && matchSource;
  });

  const getBand = (bandId) => FREQUENCY_BANDS.find(b => b.id === bandId);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-white">Semantic Targets Dictionary</h2>
        <p className="text-[#7a8499] text-sm mt-1">
          Know the sound you want but not the frequency? Find it here.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-36">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#4a5468]" />
          <input
            type="text"
            placeholder="Search goals..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#1a1e2a] border border-[#2a2f42] rounded-md pl-8 pr-3 py-1.5 text-sm text-white placeholder-[#4a5468] focus:outline-none focus:border-[#00d4ff]/40"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {CATEGORIES.map(c => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-2.5 py-1.5 rounded-md text-xs border transition-all ${
                category === c
                  ? 'bg-[#00d4ff]/10 border-[#00d4ff]/30 text-[#00d4ff]'
                  : 'bg-[#1a1e2a] border-[#2a2f42] text-[#7a8499] hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <select
          value={source}
          onChange={e => setSource(e.target.value)}
          className="bg-[#1a1e2a] border border-[#2a2f42] rounded-md px-2.5 py-1.5 text-xs text-[#7a8499] focus:outline-none focus:border-[#00d4ff]/40"
        >
          {SOURCE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Target list */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <div className="text-center py-8 text-[#4a5468] text-sm">No targets found.</div>
        )}
        {filtered.map(target => {
          const band = getBand(target.bandId);
          const isExpanded = expanded === target.id;
          return (
            <div
              key={target.id}
              className="rounded-xl border border-[#2a2f42] overflow-hidden transition-all"
            >
              <button
                onClick={() => setExpanded(isExpanded ? null : target.id)}
                className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-[#1a1e2a] transition-colors"
              >
                {/* Category badge */}
                <span className={`shrink-0 text-[9px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wide ${
                  target.category === 'Enhancement'
                    ? 'bg-[#22c55e]/10 text-[#22c55e]'
                    : 'bg-[#3b82f6]/10 text-[#3b82f6]'
                }`}>
                  {target.category === 'Enhancement' ? '+ Enhance' : '⚙ Fix'}
                </span>

                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium">{target.goal}</p>
                  <p className="text-[#7a8499] text-xs mt-0.5 truncate">{target.description}</p>
                </div>

                <div className="shrink-0 flex items-center gap-3">
                  {band && (
                    <div className="text-right hidden sm:block">
                      <p className="text-xs font-mono" style={{ color: band.color }}>
                        {formatFreqFull(target.freq)}
                      </p>
                      <p className="text-[9px] text-[#4a5468]">
                        {target.gain >= 0 ? '+' : ''}{target.gain}dB · {target.filterType}
                      </p>
                    </div>
                  )}
                  {isExpanded ? <ChevronUp size={14} className="text-[#4a5468]" /> : <ChevronDown size={14} className="text-[#4a5468]" />}
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 bg-[#0f1219] border-t border-[#2a2f42]">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                    <div>
                      <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-2">EQ Setting</p>
                      <div className="space-y-1.5">
                        {[
                          ['Frequency', formatFreqFull(target.freq)],
                          ['Filter Type', target.filterType],
                          ['Suggested Gain', `${target.gain >= 0 ? '+' : ''}${target.gain} dB`],
                          ['Q', target.Q?.toFixed(1)],
                        ].map(([label, val]) => (
                          <div key={label} className="flex justify-between text-xs">
                            <span className="text-[#4a5468]">{label}</span>
                            <span className="font-mono text-white">{val}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-2">Why it works</p>
                      <p className="text-[#7a8499] text-sm leading-relaxed">{target.whyItWorks}</p>
                    </div>
                  </div>

                  <div className="mt-3 p-3 bg-[#1a1e2a] border border-[#f59e0b]/20 rounded-lg">
                    <p className="text-[10px] font-semibold text-[#f59e0b] uppercase tracking-wider mb-1">Watch out</p>
                    <p className="text-[#7a8499] text-sm leading-relaxed">{target.watchOut}</p>
                  </div>

                  <div className="mt-3">
                    <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-1.5">Works for</p>
                    <div className="flex flex-wrap gap-1">
                      {target.sources.map(s => (
                        <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-[#1a1e2a] border border-[#2a2f42] text-[#7a8499]">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
