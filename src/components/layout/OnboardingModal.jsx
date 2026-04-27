import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Sliders, Headphones, X, ArrowRight } from 'lucide-react';

const EXPERIENCE_LEVELS = [
  {
    id: 'beginner',
    label: 'Complete Beginner',
    description: "I've never touched an EQ. I don't know what Hz means.",
    destination: '/reference',
    hint: 'Start with the Frequency Reference →',
  },
  {
    id: 'intermediate',
    label: 'Some Knowledge',
    description: "I know the basics but struggle to map targets like 'airy' or 'muddy' to actual frequencies.",
    destination: '/sandbox',
    hint: 'Jump into the EQ Sandbox →',
  },
  {
    id: 'experienced',
    label: 'Already EQ-ing',
    description: "I understand EQ but want to sharpen my ear through testing.",
    destination: '/trainer',
    hint: 'Head to the Ear Trainer →',
  },
];

const SECTIONS = [
  {
    icon: BookOpen,
    label: 'Frequency Reference',
    description: 'Interactive spectrum map, semantic targets dictionary, and instrument-specific frequency profiles.',
    color: 'text-[#3b82f6]',
    bg: 'bg-[#3b82f6]/10',
    border: 'border-[#3b82f6]/20',
  },
  {
    icon: Sliders,
    label: 'EQ Sandbox',
    description: 'Upload your own audio or use a demo track. Play with a visual parametric EQ and hear changes in real time.',
    color: 'text-[#00d4ff]',
    bg: 'bg-[#00d4ff]/10',
    border: 'border-[#00d4ff]/20',
  },
  {
    icon: Headphones,
    label: 'Ear Trainer',
    description: 'Blind frequency tests with scoring and difficulty progression. Train your ear to identify bands by sound.',
    color: 'text-[#22c55e]',
    bg: 'bg-[#22c55e]/10',
    border: 'border-[#22c55e]/20',
  },
];

export default function OnboardingModal({ onClose }) {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  const handleLevelSelect = (level) => {
    onClose();
    navigate(level.destination);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#12151e] border border-[#2a2f42] rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="relative px-8 pt-8 pb-6 border-b border-[#2a2f42]">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-[#4a5468] hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-lg bg-[#00d4ff]/10 border border-[#00d4ff]/30 flex items-center justify-center">
              <span className="text-[#00d4ff] text-sm font-bold">EQ</span>
            </div>
            <h1 className="text-xl font-bold text-white">Welcome to FreqLearn</h1>
          </div>
          <p className="text-[#7a8499] text-sm mt-1">
            An interactive tool for learning how EQ frequencies shape sound.
          </p>
        </div>

        {step === 0 ? (
          <div className="px-8 py-6">
            <p className="text-[#7a8499] text-sm mb-5">This site has three sections:</p>
            <div className="space-y-3 mb-6">
              {SECTIONS.map(({ icon: Icon, label, description, color, bg, border }) => (
                <div key={label} className={`flex gap-3 p-3 rounded-lg border ${bg} ${border}`}>
                  <div className={`mt-0.5 shrink-0 ${color}`}>
                    <Icon size={18} />
                  </div>
                  <div>
                    <p className={`text-sm font-semibold ${color}`}>{label}</p>
                    <p className="text-[#7a8499] text-xs mt-0.5">{description}</p>
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={() => setStep(1)}
              className="w-full py-2.5 bg-[#00d4ff]/10 hover:bg-[#00d4ff]/15 border border-[#00d4ff]/30 text-[#00d4ff] rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
              Where should I start? <ArrowRight size={14} />
            </button>
          </div>
        ) : (
          <div className="px-8 py-6">
            <p className="text-white text-sm font-medium mb-4">What best describes you?</p>
            <div className="space-y-2.5">
              {EXPERIENCE_LEVELS.map((level) => (
                <button
                  key={level.id}
                  onClick={() => handleLevelSelect(level)}
                  className="w-full text-left p-4 rounded-lg border border-[#2a2f42] hover:border-[#00d4ff]/40 hover:bg-[#1a1e2a] transition-all group"
                >
                  <p className="text-white text-sm font-medium group-hover:text-[#00d4ff] transition-colors">
                    {level.label}
                  </p>
                  <p className="text-[#7a8499] text-xs mt-0.5">{level.description}</p>
                  <p className="text-[#00d4ff] text-xs mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {level.hint}
                  </p>
                </button>
              ))}
            </div>
            <button
              onClick={() => setStep(0)}
              className="mt-4 text-[#4a5468] hover:text-[#7a8499] text-xs transition-colors"
            >
              ← Back
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
