import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, ChevronRight, Trophy, Zap, Upload } from 'lucide-react';
import { TRAINER_BANDS } from '../data/frequencyBands';
import { DEMO_TRACKS } from '../utils/audioGenerators';
import { formatFreqFull } from '../utils/eqMath';

const DIFFICULTY_CONFIG = {
  beginner: { label: 'Beginner', gainOptions: [6, -6], description: '5 broad bands · ±6dB changes', color: '#22c55e' },
  intermediate: { label: 'Intermediate', gainOptions: [4, -4], description: '10 specific bands · ±4dB changes', color: '#f59e0b' },
  advanced: { label: 'Advanced', gainOptions: [3, -3, 2, -2], description: '12 narrow frequencies · ±2–3dB changes', color: '#ef4444' },
};

const SCORE_KEY = 'freqlearn_scores';
const USER_FILE_ID = 'user-file';

function loadScores() {
  try { return JSON.parse(localStorage.getItem(SCORE_KEY)) || {}; } catch { return {}; }
}
function saveScores(scores) {
  localStorage.setItem(SCORE_KEY, JSON.stringify(scores));
}
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function buildChallenge(difficulty) {
  const bands = TRAINER_BANDS[difficulty];
  return { band: pickRandom(bands), gain: pickRandom(DIFFICULTY_CONFIG[difficulty].gainOptions) };
}
function buildDistractors(correctBand, allBands, count = 3) {
  const others = allBands.filter(b => b.freq !== correctBand.freq).sort(() => Math.random() - 0.5);
  return [correctBand, ...others.slice(0, count)].sort(() => Math.random() - 0.5);
}

export default function EarTrainerPage() {
  const [difficulty, setDifficulty] = useState('beginner');
  const [phase, setPhase] = useState('idle');
  const [challenge, setChallenge] = useState(null);
  const [choices, setChoices] = useState([]);
  const [selected, setSelected] = useState(null);
  const [isAB, setIsAB] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sessionScore, setSessionScore] = useState({ correct: 0, total: 0 });
  const [streak, setStreak] = useState(0);
  const [scores, setScores] = useState(loadScores);
  const [demoTrackId, setDemoTrackId] = useState('pink-noise');

  // User file state
  const [userFileName, setUserFileName] = useState(null);
  const [userFileLoading, setUserFileLoading] = useState(false);
  const fileInputRef = useRef(null);

  const audioCtxRef = useRef(null);
  const sourceRef = useRef(null);
  const gainRef = useRef(null);
  const demoBuffersRef = useRef({});

  const ensureCtx = useCallback(async () => {
    if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
    if (audioCtxRef.current.state === 'suspended') await audioCtxRef.current.resume();
    return audioCtxRef.current;
  }, []);

  const stopAudio = useCallback(() => {
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch {}
      try { sourceRef.current.disconnect(); } catch {}
      sourceRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const startAudio = useCallback(async (withFilter, challengeData) => {
    const ctx = await ensureCtx();
    stopAudio();

    // Get or generate buffer
    let buffer = demoBuffersRef.current[demoTrackId];
    if (!buffer) {
      if (demoTrackId === USER_FILE_ID) return; // no file loaded yet
      const track = DEMO_TRACKS.find(t => t.id === demoTrackId);
      if (!track) return;
      buffer = track.generator(ctx);
      demoBuffersRef.current[demoTrackId] = buffer;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    if (!gainRef.current) {
      gainRef.current = ctx.createGain();
      gainRef.current.gain.value = 0.8;
      gainRef.current.connect(ctx.destination);
    }

    if (withFilter && challengeData) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'peaking';
      filter.frequency.value = challengeData.band.freq;
      filter.gain.value = challengeData.gain;
      filter.Q.value = difficulty === 'advanced' ? 2.0 : 1.0;
      source.connect(filter);
      filter.connect(gainRef.current);
    } else {
      source.connect(gainRef.current);
    }

    sourceRef.current = source;
    source.start(0);
    setIsPlaying(true);
  }, [demoTrackId, difficulty, stopAudio, ensureCtx]);

  // Load a user-uploaded audio file into a buffer
  const handleFileUpload = useCallback(async (file) => {
    if (!file) return;
    setUserFileLoading(true);
    try {
      const ctx = await ensureCtx();
      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      demoBuffersRef.current[USER_FILE_ID] = audioBuffer;
      setUserFileName(file.name);
      setDemoTrackId(USER_FILE_ID);
      // If currently in a challenge, restart with new track
      if (phase !== 'idle') {
        stopAudio();
        setPhase('idle');
      }
    } catch (err) {
      console.error('Failed to decode audio file:', err);
    } finally {
      setUserFileLoading(false);
    }
  }, [ensureCtx, phase, stopAudio]);

  const startChallenge = async () => {
    const c = buildChallenge(difficulty);
    const allBands = TRAINER_BANDS[difficulty];
    setChallenge(c);
    setChoices(buildDistractors(c.band, allBands));
    setSelected(null);
    setIsAB(false);
    setPhase('listening');
    await startAudio(false, c);
  };

  const toggleAB = async () => {
    const next = !isAB;
    setIsAB(next);
    await startAudio(next, challenge);
  };

  const handleGuess = (choice) => {
    if (phase !== 'listening' && phase !== 'guessing') return;
    setSelected(choice);
    setPhase('reveal');
    stopAudio();

    const isCorrect = choice.freq === challenge.band.freq;
    setSessionScore(prev => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
    const newStreak = isCorrect ? streak + 1 : 0;
    setStreak(newStreak);

    const allScores = loadScores();
    const prev = allScores[difficulty] || { bestStreak: 0, totalCorrect: 0, totalAttempts: 0 };
    allScores[difficulty] = {
      bestStreak: Math.max(prev.bestStreak, newStreak),
      totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
      totalAttempts: prev.totalAttempts + 1,
    };
    saveScores(allScores);
    setScores(allScores);
  };

  const nextChallenge = () => {
    setPhase('idle');
    setChallenge(null);
    setSelected(null);
    setIsAB(false);
  };

  useEffect(() => () => stopAudio(), [stopAudio]);

  const isCorrect = selected && challenge && selected.freq === challenge.band.freq;
  const accuracy = sessionScore.total > 0 ? Math.round((sessionScore.correct / sessionScore.total) * 100) : null;
  const savedScore = scores[difficulty];

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Zap size={18} className="text-[#f59e0b]" />
            Ear Trainer
          </h1>
          <p className="text-[#7a8499] text-sm mt-0.5">
            Identify which frequency band was boosted or cut.
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          {accuracy !== null && (
            <div className="text-right">
              <p className="text-lg font-bold text-white">{accuracy}%</p>
              <p className="text-[9px] text-[#4a5468] uppercase">Accuracy</p>
            </div>
          )}
          {streak > 1 && (
            <div className="text-right">
              <p className="text-lg font-bold text-[#f59e0b]">{streak}</p>
              <p className="text-[9px] text-[#4a5468] uppercase">Streak</p>
            </div>
          )}
          {sessionScore.total > 0 && (
            <div className="text-right">
              <p className="text-lg font-bold text-white">{sessionScore.correct}/{sessionScore.total}</p>
              <p className="text-[9px] text-[#4a5468] uppercase">Score</p>
            </div>
          )}
        </div>
      </div>

      {/* Setup panel */}
      {phase === 'idle' && (
        <div className="rounded-xl border border-[#2a2f42] p-4 bg-[#12151e] space-y-4">
          {/* Difficulty */}
          <div>
            <p className="text-xs font-semibold text-[#4a5468] uppercase tracking-wider mb-2">Difficulty</p>
            <div className="flex gap-2">
              {Object.entries(DIFFICULTY_CONFIG).map(([key, cfg]) => (
                <button
                  key={key}
                  onClick={() => setDifficulty(key)}
                  className="flex-1 py-2 rounded-lg border text-sm font-medium transition-all"
                  style={difficulty === key
                    ? { color: cfg.color, backgroundColor: `${cfg.color}10`, borderColor: `${cfg.color}40` }
                    : { borderColor: '#2a2f42', color: '#7a8499' }}
                >
                  {cfg.label}
                </button>
              ))}
            </div>
            <p className="text-[#4a5468] text-xs mt-2">{DIFFICULTY_CONFIG[difficulty].description}</p>
          </div>

          {/* Test track */}
          <div>
            <p className="text-xs font-semibold text-[#4a5468] uppercase tracking-wider mb-2">Test Track</p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_TRACKS.map(t => (
                <button
                  key={t.id}
                  onClick={() => setDemoTrackId(t.id)}
                  className={`px-2.5 py-1.5 rounded-md border text-xs transition-all ${
                    demoTrackId === t.id
                      ? 'bg-[#00d4ff]/10 border-[#00d4ff]/30 text-[#00d4ff]'
                      : 'bg-[#1a1e2a] border-[#2a2f42] text-[#7a8499] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}

              {/* User file upload button */}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={userFileLoading}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs transition-all ${
                  demoTrackId === USER_FILE_ID
                    ? 'bg-[#00d4ff]/10 border-[#00d4ff]/30 text-[#00d4ff]'
                    : 'bg-[#1a1e2a] border-[#2a2f42] text-[#7a8499] hover:border-[#3a4060] hover:text-white'
                }`}
              >
                <Upload size={10} />
                {userFileLoading
                  ? 'Loading…'
                  : userFileName
                    ? <span className="max-w-[120px] truncate">{userFileName}</span>
                    : 'Your File'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={e => {
                  const file = e.target.files[0];
                  if (file) handleFileUpload(file);
                  e.target.value = '';
                }}
              />
            </div>

            {demoTrackId === USER_FILE_ID && userFileName && (
              <p className="text-[10px] text-[#4a5468] mt-1.5">
                Using: <span className="text-[#7a8499]">{userFileName}</span> — the challenge filter will be applied to your track
              </p>
            )}
            {demoTrackId === USER_FILE_ID && !userFileName && (
              <p className="text-[10px] text-[#ef4444] mt-1.5">Click "Your File" to upload an audio file first.</p>
            )}
          </div>

          {/* Best scores */}
          {savedScore && (
            <div className="flex gap-3 p-3 rounded-lg bg-[#1a1e2a] border border-[#2a2f42]">
              <Trophy size={14} className="text-[#f59e0b] shrink-0 mt-0.5" />
              <p className="text-xs text-[#7a8499]">
                Best streak: <span className="text-[#f59e0b] font-bold">{savedScore.bestStreak}</span>
                {' · '}
                All-time accuracy:{' '}
                <span className="text-white font-bold">
                  {Math.round((savedScore.totalCorrect / savedScore.totalAttempts) * 100)}%
                </span>
                {' '}({savedScore.totalAttempts} attempts)
              </p>
            </div>
          )}

          <button
            onClick={startChallenge}
            disabled={demoTrackId === USER_FILE_ID && !userFileName}
            className="w-full py-3 rounded-xl bg-[#00d4ff]/10 hover:bg-[#00d4ff]/15 border border-[#00d4ff]/30 text-[#00d4ff] font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Play size={15} />
            Start Challenge
          </button>
        </div>
      )}

      {/* Active challenge */}
      {(phase === 'listening' || phase === 'guessing' || phase === 'reveal') && challenge && (
        <div className="space-y-4">
          {/* Playback + A/B */}
          <div className="rounded-xl border border-[#2a2f42] p-4 bg-[#12151e]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm font-semibold text-white">
                  {phase === 'reveal' ? 'Result' : 'Listen and compare'}
                </p>
                <p className="text-[#4a5468] text-xs mt-0.5">
                  {phase === 'reveal'
                    ? `A ${challenge.gain > 0 ? 'boost' : 'cut'} of ${Math.abs(challenge.gain)}dB was applied at ${formatFreqFull(challenge.band.freq)}`
                    : 'Toggle A/B to compare the flat track vs. the modified version'}
                </p>
              </div>
              {phase !== 'reveal' && (
                <button
                  onClick={() => startAudio(false, challenge)}
                  className="p-2 rounded-lg bg-[#1a1e2a] border border-[#2a2f42] text-[#7a8499] hover:text-white transition-colors"
                  title="Restart playback"
                >
                  <RotateCcw size={13} />
                </button>
              )}
            </div>

            {phase !== 'reveal' && (
              <div className="flex gap-2">
                <button
                  onClick={() => { setIsAB(false); startAudio(false, challenge); }}
                  className={`flex-1 py-2.5 rounded-lg border text-sm font-semibold transition-all ${
                    !isAB
                      ? 'bg-[#3b82f6]/15 border-[#3b82f6]/40 text-[#3b82f6]'
                      : 'border-[#2a2f42] text-[#7a8499] hover:text-white'
                  }`}
                >
                  A — Flat
                </button>
                <button
                  onClick={toggleAB}
                  className={`flex-1 py-2.5 rounded-lg border text-sm font-semibold transition-all ${
                    isAB
                      ? 'bg-[#00d4ff]/15 border-[#00d4ff]/40 text-[#00d4ff]'
                      : 'border-[#2a2f42] text-[#7a8499] hover:text-white'
                  }`}
                >
                  B — Modified
                </button>
              </div>
            )}

            {phase !== 'reveal' && (
              <div className="flex items-center gap-1.5 mt-2">
                <div className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-[#22c55e] animate-pulse' : 'bg-[#2a3045]'}`} />
                <span className="text-[10px] text-[#4a5468]">
                  {isPlaying ? (isAB ? 'Playing modified (B)' : 'Playing flat (A)') : 'Stopped'}
                </span>
                {demoTrackId === USER_FILE_ID && userFileName && (
                  <span className="text-[10px] text-[#4a5468] ml-2">· {userFileName}</span>
                )}
              </div>
            )}
          </div>

          {/* Multiple choice */}
          {phase !== 'reveal' && (
            <div>
              <p className="text-xs font-semibold text-[#4a5468] uppercase tracking-wider mb-2">
                Which frequency band was changed?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {choices.map(choice => (
                  <button
                    key={choice.freq}
                    onClick={() => handleGuess(choice)}
                    className="text-left px-4 py-3 rounded-xl border border-[#2a2f42] bg-[#12151e] hover:bg-[#1a1e2a] hover:border-[#3a4060] transition-all group"
                  >
                    <p className="text-white text-sm font-semibold group-hover:text-[#00d4ff] transition-colors">
                      {choice.label}
                    </p>
                    <p className="text-[#4a5468] text-xs mt-0.5">{choice.description}</p>
                    <p className="text-[#2a3045] text-[10px] font-mono mt-1">{formatFreqFull(choice.freq)}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Reveal */}
          {phase === 'reveal' && selected && (
            <div className={`rounded-xl border p-5 ${
              isCorrect ? 'bg-[#22c55e]/5 border-[#22c55e]/30' : 'bg-[#ef4444]/5 border-[#ef4444]/30'
            }`}>
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isCorrect ? 'bg-[#22c55e]/20' : 'bg-[#ef4444]/20'
                }`}>
                  <span className={`text-base ${isCorrect ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                    {isCorrect ? '✓' : '✗'}
                  </span>
                </div>
                <div className="flex-1">
                  <p className={`font-bold text-base ${isCorrect ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                    {isCorrect ? 'Correct!' : 'Not quite.'}
                  </p>
                  {!isCorrect && (
                    <p className="text-[#7a8499] text-sm mt-0.5">
                      You guessed <span className="text-white font-medium">{selected.label}</span> — the correct answer was{' '}
                      <span className="text-[#00d4ff] font-medium">{challenge.band.label}</span>.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 p-3 rounded-lg bg-[#0b0d12]/60 space-y-2">
                {[
                  ['Frequency applied', <span className="font-mono text-[#00d4ff]">{formatFreqFull(challenge.band.freq)}</span>],
                  ['Amount', <span className={`font-mono font-bold ${challenge.gain > 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>{challenge.gain > 0 ? '+' : ''}{challenge.gain} dB</span>],
                  ['Band character', <span className="text-white text-right">{challenge.band.description}</span>],
                ].map(([label, val]) => (
                  <div key={label} className="flex items-center justify-between text-sm">
                    <span className="text-[#4a5468]">{label}</span>
                    {val}
                  </div>
                ))}
              </div>

              {streak > 1 && (
                <div className="mt-3 flex items-center gap-2 text-[#f59e0b] text-sm font-medium">
                  <Trophy size={14} /> {streak} in a row!
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <button
                  onClick={startChallenge}
                  className="flex-1 py-2.5 rounded-xl bg-[#00d4ff]/10 hover:bg-[#00d4ff]/15 border border-[#00d4ff]/30 text-[#00d4ff] font-semibold transition-all flex items-center justify-center gap-2 text-sm"
                >
                  <ChevronRight size={14} /> Next Challenge
                </button>
                <button
                  onClick={nextChallenge}
                  className="px-4 py-2.5 rounded-xl bg-[#1a1e2a] border border-[#2a2f42] text-[#7a8499] hover:text-white transition-all text-sm"
                >
                  Change Settings
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Progress */}
      {Object.keys(scores).length > 0 && phase === 'idle' && (
        <div className="rounded-xl border border-[#2a2f42] p-4 bg-[#12151e]">
          <p className="text-xs font-semibold text-[#4a5468] uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Trophy size={11} className="text-[#f59e0b]" /> Your Progress
          </p>
          <div className="space-y-2">
            {Object.entries(DIFFICULTY_CONFIG).map(([key, cfg]) => {
              const s = scores[key];
              if (!s) return null;
              const acc = Math.round((s.totalCorrect / s.totalAttempts) * 100);
              return (
                <div key={key} className="flex items-center gap-3">
                  <span className="text-xs w-24 shrink-0" style={{ color: cfg.color }}>{cfg.label}</span>
                  <div className="flex-1 h-1.5 bg-[#1a1e2a] rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${acc}%`, backgroundColor: cfg.color }} />
                  </div>
                  <span className="text-xs font-mono text-[#7a8499] w-10 text-right">{acc}%</span>
                  <span className="text-[10px] text-[#4a5468] w-16 text-right">{s.totalAttempts} tries</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
