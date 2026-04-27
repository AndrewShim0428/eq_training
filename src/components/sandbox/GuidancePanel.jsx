import { formatFreqFull } from '../../utils/eqMath';
import { SEMANTIC_TARGETS } from '../../data/semanticTargets';

export default function GuidancePanel({ band, nodeInfo }) {
  if (!band) {
    return (
      <div className="h-full flex flex-col justify-center items-center text-center px-4">
        <div className="w-10 h-10 rounded-full bg-[#1a1e2a] flex items-center justify-center mb-3">
          <span className="text-[#3a4060] text-lg">↔</span>
        </div>
        <p className="text-[#4a5468] text-sm">
          Drag an EQ node to see guidance for that frequency range
        </p>
      </div>
    );
  }

  const relatedTargets = SEMANTIC_TARGETS.filter(t => t.bandId === band.id).slice(0, 2);
  const gainDesc = nodeInfo?.gain !== undefined
    ? nodeInfo.gain > 0.5 ? 'boost' : nodeInfo.gain < -0.5 ? 'cut' : 'flat'
    : null;

  return (
    <div className="h-full flex flex-col gap-3 overflow-y-auto p-4">
      {/* Band header */}
      <div
        className="rounded-lg p-3 border"
        style={{
          backgroundColor: band.colorDim,
          borderColor: `${band.color}30`,
        }}
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-bold tracking-wide uppercase" style={{ color: band.color }}>
            {band.name}
          </span>
          {nodeInfo && (
            <span className="text-xs font-mono text-[#7a8499]">
              {formatFreqFull(nodeInfo.frequency)}
              {nodeInfo.gain !== undefined && (
                <span style={{ color: nodeInfo.gain > 0 ? '#22c55e' : nodeInfo.gain < 0 ? '#ef4444' : '#7a8499' }}>
                  {' '}{nodeInfo.gain >= 0 ? '+' : ''}{nodeInfo.gain?.toFixed(1)}dB
                </span>
              )}
            </span>
          )}
        </div>
        <p className="text-[#e2e8f0] text-xs leading-relaxed">{band.character}</p>
      </div>

      {/* Boost/cut guidance */}
      {gainDesc && gainDesc !== 'flat' && (
        <div className="rounded-lg p-3 bg-[#1a1e2a] border border-[#2a2f42]">
          <p className="text-xs font-semibold text-[#7a8499] uppercase tracking-wide mb-1">
            {gainDesc === 'boost' ? '↑ Boosting here' : '↓ Cutting here'}
          </p>
          <p className="text-[#e2e8f0] text-xs leading-relaxed">
            {gainDesc === 'boost' ? band.boostEffect : band.cutEffect}
          </p>
        </div>
      )}

      {/* Instruments */}
      <div>
        <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-1.5">
          What lives here
        </p>
        <div className="flex flex-wrap gap-1">
          {band.instruments.map(inst => (
            <span
              key={inst}
              className="text-[10px] px-2 py-0.5 rounded-full border"
              style={{ color: band.color, borderColor: `${band.color}30`, backgroundColor: band.colorDim }}
            >
              {inst}
            </span>
          ))}
        </div>
      </div>

      {/* Real-world analogy */}
      <div className="rounded-lg p-3 bg-[#1a1e2a] border border-[#2a2f42]">
        <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-1">
          Real-world context
        </p>
        <p className="text-[#7a8499] text-xs leading-relaxed">{band.analogy}</p>
      </div>

      {/* Related targets */}
      {relatedTargets.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold text-[#4a5468] uppercase tracking-wider mb-1.5">
            Related goals
          </p>
          <div className="space-y-1.5">
            {relatedTargets.map(target => (
              <div key={target.id} className="rounded-md p-2.5 bg-[#1a1e2a] border border-[#2a2f42]">
                <p className="text-[#00d4ff] text-xs font-medium">{target.goal}</p>
                <p className="text-[#7a8499] text-[10px] mt-0.5 leading-relaxed">{target.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
