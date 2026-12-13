import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Zap,
  Trophy,
  Flame,
  Timer,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Sparkles,
  Award,
  Volume2,
  VolumeX,
  StopCircle,
} from 'lucide-react';
import { EQUIVALENT_UNITS } from '../data/units';
import { FLASHCARDS } from '../data/flashcards';
import { MathBlock, MathText } from './MathText';
import { playClick, playCorrect, playLevelUp, playWrong } from '../utils/soundEngine';

export interface SpeedBlitzGameProps {
  soundEnabled: boolean;
  highScore: number;
  onFinishBlitz: (score: number, xpEarned: number) => void;
}

type BlitzFilter = 'mixed' | 'units' | 'cards';

interface BlitzOption {
  id: string;
  text?: string;
  latex?: string;
}

interface BlitzChallenge {
  id: string;
  sourceTag: string;
  chapterId: number;
  prompt: string;
  promptLatex?: string;
  options: BlitzOption[];
  correctIndex: number;
}

interface MissedRecord {
  prompt: string;
  promptLatex?: string;
  correctOption: BlitzOption;
}

const BLITZ_DURATION_MS = 60_000;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Strips markdown bold markers and trims overly long flashcard backs
 * without ever slicing inside a $...$ or $$...$$ LaTeX expression.
 */
function formatCardOptionText(raw: string): string {
  const cleaned = raw.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 92) return cleaned;

  const tokens = cleaned.match(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|[^$]+)/g) ?? [cleaned];
  let out = '';
  for (const tok of tokens) {
    if (tok.startsWith('$')) {
      if (out.length + tok.length > 118 && out.length > 20) break;
      out += tok;
    } else {
      const remaining = 104 - out.length;
      if (remaining <= 0) break;
      if (tok.length <= remaining) {
        out += tok;
      } else {
        const cut = tok.slice(0, remaining);
        const lastBreak = Math.max(
          cut.lastIndexOf('—'),
          cut.lastIndexOf('،'),
          cut.lastIndexOf('!'),
          cut.lastIndexOf('.'),
          cut.lastIndexOf(' ')
        );
        out += (lastBreak > 12 ? cut.slice(0, lastBreak) : cut).trim() + '...';
        break;
      }
    }
  }
  return out.trim() || cleaned.slice(0, 92);
}

function getComboMultiplier(streak: number): 1 | 2 | 3 | 4 {
  if (streak >= 10) return 4;
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

function generateBlitzDeck(filter: BlitzFilter): BlitzChallenge[] {
  const challenges: BlitzChallenge[] = [];
  let seq = 0;

  // 1) Equivalent Units challenges (Type A: Quantity -> Equivalent Unit, Type B: Unit -> Quantity)
  if (filter === 'mixed' || filter === 'units') {
    const unitPool = EQUIVALENT_UNITS.filter((u) => u.chapterId >= 1 && u.chapterId <= 7);

    // Map each equivalent string to how many distinct quantities contain it (for unambiguous reverse questions)
    const eqUsageCount = new Map<string, number>();
    for (const u of unitPool) {
      for (const eq of u.equivalentsLatex) {
        eqUsageCount.set(eq, (eqUsageCount.get(eq) ?? 0) + 1);
      }
    }

    for (const item of unitPool) {
      const nonTrivialEqs =
        item.equivalentsLatex.length > 1
          ? item.equivalentsLatex.slice(1)
          : item.equivalentsLatex;

      // Generate up to 2 forward questions per quantity using different equivalent forms
      const pickedForwards = shuffleArray(nonTrivialEqs).slice(0, 2);
      for (const correctEq of pickedForwards) {
        const wrongCandidates = shuffleArray(
          unitPool
            .filter((other) => other.id !== item.id)
            .flatMap((other) =>
              other.equivalentsLatex.length > 1
                ? other.equivalentsLatex.slice(1)
                : other.equivalentsLatex
            )
            .filter((eq) => eq !== correctEq && !item.equivalentsLatex.includes(eq))
        );

        const uniqueWrongs: string[] = [];
        for (const w of wrongCandidates) {
          if (!uniqueWrongs.includes(w)) uniqueWrongs.push(w);
          if (uniqueWrongs.length === 3) break;
        }
        if (uniqueWrongs.length < 3) continue;

        const rawOpts: BlitzOption[] = [
          { id: `opt-c-${seq}`, latex: correctEq },
          ...uniqueWrongs.map((w, idx) => ({ id: `opt-w-${seq}-${idx}`, latex: w })),
        ];
        const shuffled = shuffleArray(rawOpts);
        const correctIndex = shuffled.findIndex((o) => o.id === `opt-c-${seq}`);

        challenges.push({
          id: `blitz-u-fwd-${seq++}`,
          sourceTag: 'یەکەی هاوتا',
          chapterId: item.chapterId,
          prompt: `کام لەمانە یەکەی هاوتای ${item.quantity} ($${item.symbol}$ — ${item.siUnit})ـە؟`,
          options: shuffled,
          correctIndex,
        });
      }

      // Generate 1 reverse question per quantity (given equivalent unit -> pick quantity)
      const uniqueEqs = nonTrivialEqs.filter((eq) => (eqUsageCount.get(eq) ?? 0) === 1);
      if (uniqueEqs.length > 0) {
        const chosenEq = uniqueEqs[Math.floor(Math.random() * uniqueEqs.length)];
        const wrongItems = shuffleArray(unitPool.filter((other) => other.id !== item.id)).slice(0, 3);
        if (wrongItems.length === 3) {
          const rawOpts: BlitzOption[] = [
            { id: `opt-rc-${seq}`, text: `${item.quantity} ($${item.symbol}$)` },
            ...wrongItems.map((w, idx) => ({
              id: `opt-rw-${seq}-${idx}`,
              text: `${w.quantity} ($${w.symbol}$)`,
            })),
          ];
          const shuffled = shuffleArray(rawOpts);
          const correctIndex = shuffled.findIndex((o) => o.id === `opt-rc-${seq}`);

          challenges.push({
            id: `blitz-u-rev-${seq++}`,
            sourceTag: 'یەکەی هاوتا',
            chapterId: item.chapterId,
            prompt: 'ئەم یەکە هاوتایە هی کام بڕی فیزیایییە؟',
            promptLatex: chosenEq,
            options: shuffled,
            correctIndex,
          });
        }
      }
    }
  }

  // 2) Flashcards Definitions & Wizari Traps challenges
  if (filter === 'mixed' || filter === 'cards') {
    const validCards = FLASHCARDS.filter(
      (c) =>
        c.chapterId >= 1 &&
        c.chapterId <= 7 &&
        (c.category === 'definition' || c.category === 'trap')
    );

    const defCards = validCards.filter((c) => c.category === 'definition');
    const trapCards = validCards.filter((c) => c.category === 'trap');

    for (const card of validCards) {
      const correctText = formatCardOptionText(card.back);
      const samePool = card.category === 'definition' ? defCards : trapCards;
      const fallbackPool = card.category === 'definition' ? trapCards : defCards;

      const candidateWrongs = [
        ...shuffleArray(samePool.filter((c) => c.id !== card.id)),
        ...shuffleArray(fallbackPool),
      ];

      const uniqueWrongTexts: string[] = [];
      for (const other of candidateWrongs) {
        const formatted = formatCardOptionText(other.back);
        if (
          formatted &&
          formatted !== correctText &&
          !uniqueWrongTexts.includes(formatted)
        ) {
          uniqueWrongTexts.push(formatted);
        }
        if (uniqueWrongTexts.length === 3) break;
      }

      if (uniqueWrongTexts.length < 3) continue;

      const rawOpts: BlitzOption[] = [
        { id: `opt-fc-c-${seq}`, text: correctText },
        ...uniqueWrongTexts.map((txt, idx) => ({ id: `opt-fc-w-${seq}-${idx}`, text: txt })),
      ];
      const shuffled = shuffleArray(rawOpts);
      const correctIndex = shuffled.findIndex((o) => o.id === `opt-fc-c-${seq}`);

      challenges.push({
        id: `blitz-fc-${seq++}`,
        sourceTag: card.category === 'trap' ? 'تەڵەی وزاری' : 'پێناسەی وزاری',
        chapterId: card.chapterId,
        prompt: card.front.replace(/\*\*/g, ''),
        promptLatex: card.frontLatex,
        options: shuffled,
        correctIndex,
      });
    }
  }

  return shuffleArray(challenges);
}

export const SpeedBlitzGame: React.FC<SpeedBlitzGameProps> = ({
  soundEnabled,
  highScore,
  onFinishBlitz,
}) => {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'finished'>('ready');
  const [filter, setFilter] = useState<BlitzFilter>('mixed');
  const [deck, setDeck] = useState<BlitzChallenge[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [remainingMs, setRemainingMs] = useState(BLITZ_DURATION_MS);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [lastPoints, setLastPoints] = useState<number | null>(null);

  const [flash, setFlash] = useState<'none' | 'correct' | 'wrong'>('none');
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [missed, setMissed] = useState<MissedRecord[]>([]);
  const [earnedXp, setEarnedXp] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const endTimeRef = useRef<number>(0);
  const finishedRef = useRef<boolean>(false);
  const advanceTimerRef = useRef<number | null>(null);

  // Latest run metrics in refs so timer callback reads fresh values safely
  const scoreRef = useRef(0);
  const correctRef = useRef(0);

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const concludeGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearAdvanceTimer();

    const finalScore = scoreRef.current;
    const finalCorrect = correctRef.current;
    const xp =
      finalCorrect === 0 ? 0 : Math.max(10, Math.round(finalScore / 3) + finalCorrect * 2);
    const beatBest = finalScore > highScore && finalScore > 0;

    setRemainingMs(0);
    setEarnedXp(xp);
    setIsNewRecord(beatBest);
    setPhase('finished');

    if (beatBest || finalScore >= 100) {
      playLevelUp(soundEnabled);
    } else if (finalScore > 0) {
      playCorrect(soundEnabled);
    }

    onFinishBlitz(finalScore, xp);
  }, [highScore, onFinishBlitz, soundEnabled]);

  const startGame = (chosenFilter: BlitzFilter = filter) => {
    playClick(soundEnabled);
    clearAdvanceTimer();
    const generated = generateBlitzDeck(chosenFilter);
    setDeck(generated);
    setQIdx(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setLastPoints(null);
    setFlash('none');
    setPickedIndex(null);
    setMissed([]);
    setEarnedXp(0);
    setIsNewRecord(false);

    scoreRef.current = 0;
    correctRef.current = 0;
    finishedRef.current = false;
    endTimeRef.current = Date.now() + BLITZ_DURATION_MS;
    setRemainingMs(BLITZ_DURATION_MS);
    setPhase('playing');
  };

  // High-precision 60s countdown loop
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      const left = Math.max(0, endTimeRef.current - Date.now());
      setRemainingMs(left);
      if (left <= 0) {
        window.clearInterval(id);
        concludeGame();
      }
    }, 60);
    return () => window.clearInterval(id);
  }, [phase, concludeGame]);

  // Cleanup pending timers on unmount
  useEffect(() => {
    return () => clearAdvanceTimer();
  }, []);

  const currentQuestion = deck.length > 0 ? deck[qIdx % deck.length] : null;
  const currentMultiplier = getComboMultiplier(streak);

  const handleSelectOption = useCallback(
    (optIndex: number) => {
      if (phase !== 'playing' || !currentQuestion || pickedIndex !== null) return;

      setPickedIndex(optIndex);
      setAnsweredCount((c) => c + 1);

      const isRight = optIndex === currentQuestion.correctIndex;
      if (isRight) {
        const nextStreak = streak + 1;
        const mult = getComboMultiplier(nextStreak);
        const gained = 10 * mult;

        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setCorrectCount((c) => {
          correctRef.current = c + 1;
          return c + 1;
        });
        setScore((s) => {
          scoreRef.current = s + gained;
          return s + gained;
        });
        setLastPoints(gained);
        setFlash('correct');

        if (nextStreak % 5 === 0) {
          playLevelUp(soundEnabled);
        } else {
          playCorrect(soundEnabled);
        }
      } else {
        setStreak(0);
        setLastPoints(0);
        setFlash('wrong');
        playWrong(soundEnabled);
        setMissed((prev) => [
          ...prev,
          {
            prompt: currentQuestion.prompt,
            promptLatex: currentQuestion.promptLatex,
            correctOption: currentQuestion.options[currentQuestion.correctIndex],
          },
        ]);
      }

      const delay = isRight ? 300 : 620;
      advanceTimerRef.current = window.setTimeout(() => {
        if (finishedRef.current) return;
        setPickedIndex(null);
        setFlash('none');
        setQIdx((prev) => {
          const next = prev + 1;
          if (next >= deck.length && deck.length > 0) {
            setDeck((d) => shuffleArray(d));
            return 0;
          }
          return next;
        });
      }, delay);
    },
    [phase, currentQuestion, pickedIndex, streak, soundEnabled, deck.length]
  );

  // Keyboard shortcuts 1-4 during active play
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1') handleSelectOption(0);
      else if (e.key === '2') handleSelectOption(1);
      else if (e.key === '3') handleSelectOption(2);
      else if (e.key === '4') handleSelectOption(3);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleSelectOption]);

  const timePercent = Math.max(0, Math.min(100, (remainingMs / BLITZ_DURATION_MS) * 100));
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const accuracy =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const totalAvailablePool = useMemo(() => {
    const defAndTrapCount = FLASHCARDS.filter(
      (c) => c.category === 'definition' || c.category === 'trap'
    ).length;
    return EQUIVALENT_UNITS.length * 3 + defAndTrapCount;
  }, []);

  const timerGradient =
    secondsLeft > 20
      ? 'linear-gradient(90deg, #0ea5e9, #34d399)'
      : secondsLeft > 10
        ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
        : 'linear-gradient(90deg, #e11d48, #fb7185)';

  // ================= READY / INTRO SCREEN =================
  if (phase === 'ready') {
    return (
      <div
        className="card"
        style={{
          padding: 28,
          background:
            'linear-gradient(145deg, rgba(14,165,233,0.14), rgba(99,102,241,0.14) 55%, rgba(251,191,36,0.12))',
          borderColor: 'rgba(56, 189, 248, 0.38)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 22,
          }}
        >
          <div style={{ maxWidth: 600 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="pill pill-gold">
                <Zap size={13} /> چالێنجی خێرایی ٦٠ چرکە
              </span>
              <span className="pill pill-blue">بەشەکانی ١ تا ٧</span>
              <span className="pill pill-emerald">
                {soundEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
                {soundEnabled ? 'دەنگی کارلێکی چالاکە' : 'دەنگ بێدەنگە'}
              </span>
            </div>
            <h2 style={{ fontSize: 24, marginBottom: 8 }}>
              چالێنجی بروسکەیی فیزیای وزاری (Speed Blitz)
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              لە ماوەی تەنها ٦٠ چرکەدا زۆرترین یەکە هاوتاکان (تێسلا، وێبەر، هێنری، ئۆم، G، μ₀)
              و پێناسە و تەڵە وزارییەکان بناسەوە! هەرچەند زنجیرەی وەڵامی ڕاستت درێژتر بێت،
              لێکدانی خاڵەکانت دەبێتە ×٢، ×٣، تا ×٤!
            </p>
          </div>

          <div
            style={{
              padding: '14px 22px',
              borderRadius: 16,
              background: 'var(--bg-card)',
              border: '1px solid rgba(251, 191, 36, 0.45)',
              textAlign: 'center',
              minWidth: 170,
            }}
          >
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
              <Trophy size={14} color="#fbbf24" style={{ verticalAlign: 'middle', marginLeft: 5 }} />
              بەرزترین خاڵت (High Score)
            </div>
            <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--accent-gold)' }}>
              {highScore}
            </div>
          </div>
        </div>

        {/* Mode Selector */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
            جۆری چالێنج هەڵبژێرە:
          </div>
          <div className="grid-3">
            {[
              {
                key: 'mixed' as BlitzFilter,
                title: 'تێکەڵ (پێشنیارکراو)',
                desc: 'یەکە هاوتاکان + پێناسە و تەڵە وزارییەکان',
              },
              {
                key: 'units' as BlitzFilter,
                title: 'تەنها یەکە هاوتاکان',
                desc: 'تێسلا، وێبەر، هێنری، ئۆم، G و μ₀',
              },
              {
                key: 'cards' as BlitzFilter,
                title: 'پێناسە و تەڵە وزارییەکان',
                desc: 'وەڵامدانەوەی خێرای فلاش کارتە سەرەکییەکان',
              },
            ].map((item) => {
              const active = filter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    playClick(soundEnabled);
                    setFilter(item.key);
                  }}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 14,
                    textAlign: 'right',
                    background: active ? 'rgba(56, 189, 248, 0.16)' : 'var(--bg-card)',
                    border: active
                      ? '2px solid var(--accent)'
                      : '1px solid var(--border)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ fontSize: 14.5, fontWeight: 800, marginBottom: 4 }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {item.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Multiplier Legend + Start CTA */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
            paddingTop: 16,
            borderTop: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="pill pill-blue">×١ بنچینەیی (+١٠)</span>
            <span className="pill pill-emerald">٣ ڕاست = ×٢ (+٢٠)</span>
            <span className="pill pill-purple">٦ ڕاست = ×٣ (+٣٠)</span>
            <span className="pill pill-gold">١٠+ ڕاست = ×٤ (+٤٠)</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              • کلیدی ١ تا ٤ لە کیبۆردیش کاردەکات! ({totalAvailablePool}+ چالێنج)
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '12px 28px', fontSize: 16 }}
            onClick={() => startGame(filter)}
          >
            <Play size={19} /> دەستپێکردنی چالێنجی ٦٠ چرکە
          </button>
        </div>
      </div>
    );
  }

  // ================= FINISHED SUMMARY SCREEN =================
  if (phase === 'finished') {
    const displayedBest = Math.max(highScore, score);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div
          className="card"
          style={{
            padding: 28,
            textAlign: 'center',
            background: isNewRecord
              ? 'linear-gradient(145deg, rgba(251,191,36,0.18), rgba(52,211,153,0.14), var(--bg-card))'
              : 'var(--bg-card)',
            borderColor: isNewRecord ? 'rgba(251, 191, 36, 0.55)' : 'var(--border-strong)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 20,
                background: isNewRecord
                  ? 'linear-gradient(135deg, #f59e0b, #fbbf24)'
                  : 'linear-gradient(135deg, #0ea5e9, #6366f1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isNewRecord ? '#090e1a' : '#fff',
                boxShadow: '0 12px 28px rgba(14, 165, 233, 0.28)',
              }}
            >
              {isNewRecord ? <Trophy size={34} /> : <Award size={34} />}
            </div>
          </div>

          {isNewRecord && (
            <div style={{ marginBottom: 8 }}>
              <span className="pill pill-gold" style={{ fontSize: 13.5, padding: '5px 14px' }}>
                <Sparkles size={14} /> ڕیکۆردی نوێی کەسیت شکاند!
              </span>
            </div>
          )}

          <h2 style={{ fontSize: 25, marginBottom: 6 }}>کۆتایی چالێنجی خێرایی ٦٠ چرکە!</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20 }}>
            {score >= 160
              ? 'ئاستێکی نایابی وزاری! خێرایی بیرکردنەوە و ناسینەوەی یەکەکانت بێوێنەیە!'
              : score >= 80
                ? 'ئافەرین! بەردەوام بە تا ڕیکۆردی سەروو ١٥٠ خاڵ بشکێنیت.'
                : 'سەرەتایەکی باشە! جارێکی تر تاقی بکەرەوە تا کۆمبۆی ×٤ بەدەست بهێنیت.'}
          </p>

          <div className="grid-4" style={{ marginBottom: 22 }}>
            <div className="card" style={{ background: 'var(--bg-input)', padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>خاڵی کۆتایی</div>
              <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--accent)' }}>{score}</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                بەرزترین: {displayedBest}
              </div>
            </div>

            <div className="card" style={{ background: 'var(--bg-input)', padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>XP بەدەستهاتوو</div>
              <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--accent-gold)' }}>
                +{earnedXp}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>زیادکرا بۆ ئاستت</div>
            </div>

            <div className="card" style={{ background: 'var(--bg-input)', padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>ڕێژەی وردی</div>
              <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--accent-emerald)' }}>
                {accuracy}%
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                {correctCount} ڕاست لە {answeredCount}
              </div>
            </div>

            <div className="card" style={{ background: 'var(--bg-input)', padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>باشترین زنجیرە</div>
              <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--accent-rose)' }}>
                {bestStreak}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                لێکدانی ×{getComboMultiplier(bestStreak)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={() => startGame(filter)}>
              <RotateCcw size={16} /> یاریکردنەوە (٦٠ چرکە)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                playClick(soundEnabled);
                setPhase('ready');
              }}
            >
              گۆڕینی جۆری چالێنج
            </button>
          </div>
        </div>

        {/* Missed Questions Quick Learning Review */}
        {missed.length > 0 && (
          <div className="card">
            <h3 style={{ fontSize: 16, marginBottom: 12, color: 'var(--accent-rose)' }}>
              پێداچوونەوەی خێرای هەڵەکانت ({missed.length} پرسیار)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {missed.slice(0, 8).map((m, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 12,
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                    <MathText text={m.prompt} />
                  </div>
                  {m.promptLatex && (
                    <div style={{ fontSize: 15 }}>
                      <MathBlock latex={m.promptLatex} />
                    </div>
                  )}
                  <div
                    style={{
                      fontSize: 13,
                      color: 'var(--accent-emerald)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      flexWrap: 'wrap',
                    }}
                  >
                    <CheckCircle2 size={14} />
                    <span>وەڵامی ڕاست:</span>
                    {m.correctOption.latex ? (
                      <MathBlock latex={m.correctOption.latex} />
                    ) : (
                      <MathText text={m.correctOption.text ?? ''} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================= ACTIVE 60-SECOND PLAYING ARENA =================
  return (
    <div
      className="card"
      style={{
        padding: 24,
        position: 'relative',
        transition: 'box-shadow 0.16s ease, border-color 0.16s ease',
        borderColor:
          flash === 'correct'
            ? 'rgba(52, 211, 153, 0.85)'
            : flash === 'wrong'
              ? 'rgba(251, 113, 133, 0.85)'
              : 'var(--border-strong)',
        boxShadow:
          flash === 'correct'
            ? '0 0 0 3px rgba(52, 211, 153, 0.25), var(--shadow-lg)'
            : flash === 'wrong'
              ? '0 0 0 3px rgba(251, 113, 133, 0.25), var(--shadow-lg)'
              : 'var(--shadow-lg)',
      }}
    >
      {/* Top HUD: Timer, Score, Combo Multiplier, Stop */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            dir="ltr"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 12,
              background:
                secondsLeft <= 10 ? 'rgba(244, 63, 94, 0.18)' : 'var(--bg-input)',
              border:
                secondsLeft <= 10
                  ? '1px solid rgba(244, 63, 94, 0.55)'
                  : '1px solid var(--border)',
              fontFamily: 'monospace',
              fontSize: 20,
              fontWeight: 800,
              color:
                secondsLeft <= 10
                  ? 'var(--accent-rose)'
                  : secondsLeft <= 20
                    ? 'var(--accent-gold)'
                    : 'var(--accent)',
            }}
          >
            <Timer size={18} />
            {secondsLeft}s
          </div>

          <div
            style={{
              padding: '6px 14px',
              borderRadius: 12,
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              fontSize: 15,
              fontWeight: 800,
            }}
          >
            خاڵ: <span style={{ color: 'var(--accent-gold)' }}>{score}</span>
            {lastPoints !== null && lastPoints > 0 && flash === 'correct' && (
              <span style={{ color: 'var(--accent-emerald)', fontSize: 12.5, marginRight: 6 }}>
                +{lastPoints}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            className={`pill ${
              currentMultiplier === 4
                ? 'pill-gold'
                : currentMultiplier === 3
                  ? 'pill-purple'
                  : currentMultiplier === 2
                    ? 'pill-emerald'
                    : 'pill-blue'
            }`}
            style={{ fontSize: 13.5, padding: '5px 12px' }}
          >
            <Flame size={14} /> کۆمبۆ ×{currentMultiplier} ({streak} ڕاست)
          </span>

          <span className="pill" style={{ fontSize: 12 }}>
            <Trophy size={12} color="#fbbf24" /> ڕیکۆرد: {Math.max(highScore, score)}
          </span>

          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '6px 10px', fontSize: 12 }}
            onClick={concludeGame}
          >
            <StopCircle size={14} /> کۆتایی
          </button>
        </div>
      </div>

      {/* Live 60s Countdown Progress Bar */}
      <div
        className="progress-track"
        style={{ height: 11, marginBottom: 22, background: 'var(--bg-input)' }}
      >
        <div
          style={{
            height: '100%',
            width: `${timePercent}%`,
            borderRadius: 99,
            background: timerGradient,
            transition: 'width 60ms linear',
          }}
        />
      </div>

      {/* Question Card */}
      {currentQuestion && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              <span className="pill pill-purple">{currentQuestion.sourceTag}</span>
              <span className="pill pill-blue">بەشی {currentQuestion.chapterId}</span>
            </div>
            <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              وەڵامدراو: {answeredCount} • ڕاست: {correctCount}
            </span>
          </div>

          <div
            style={{
              padding: '20px 22px',
              borderRadius: 16,
              background:
                flash === 'correct'
                  ? 'rgba(52, 211, 153, 0.12)'
                  : flash === 'wrong'
                    ? 'rgba(251, 113, 133, 0.12)'
                    : 'var(--bg-input)',
              border: '1px solid var(--border)',
              marginBottom: 18,
              textAlign: 'center',
              minHeight: 112,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              transition: 'background 0.14s ease',
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.65 }}>
              <MathText text={currentQuestion.prompt} />
            </div>
            {currentQuestion.promptLatex && (
              <div style={{ fontSize: 22 }}>
                <MathBlock latex={currentQuestion.promptLatex} display />
              </div>
            )}
          </div>

          {/* 4 Fast Answer Options */}
          <div className="grid-2" style={{ gap: 12 }}>
            {currentQuestion.options.map((opt, idx) => {
              const isPicked = pickedIndex === idx;
              const isCorrectOpt = idx === currentQuestion.correctIndex;
              const reveal = pickedIndex !== null;

              let bg = 'var(--bg-elevated)';
              let borderColor = 'var(--border-strong)';
              if (reveal) {
                if (isCorrectOpt) {
                  bg = 'rgba(52, 211, 153, 0.22)';
                  borderColor = '#34d399';
                } else if (isPicked) {
                  bg = 'rgba(251, 113, 133, 0.22)';
                  borderColor = '#fb7185';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={reveal}
                  onClick={() => handleSelectOption(idx)}
                  style={{
                    padding: '16px 18px',
                    borderRadius: 15,
                    background: bg,
                    border: `2px solid ${borderColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    textAlign: 'right',
                    minHeight: 74,
                    transition: 'transform 0.12s ease, border-color 0.12s ease, background 0.12s ease',
                    cursor: reveal ? 'default' : 'pointer',
                  }}
                >
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 9,
                      background: reveal && isCorrectOpt
                        ? '#34d399'
                        : reveal && isPicked
                          ? '#fb7185'
                          : 'var(--bg-card)',
                      color:
                        reveal && (isCorrectOpt || isPicked)
                          ? '#090e1a'
                          : 'var(--text-secondary)',
                      fontWeight: 800,
                      fontSize: 13.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {reveal && isCorrectOpt ? (
                      <CheckCircle2 size={17} />
                    ) : reveal && isPicked ? (
                      <XCircle size={17} />
                    ) : (
                      idx + 1
                    )}
                  </span>

                  <div
                    style={{
                      flex: 1,
                      fontSize: opt.latex ? 17 : 14,
                      fontWeight: 700,
                      lineHeight: 1.55,
                      display: 'flex',
                      justifyContent: opt.latex ? 'center' : 'flex-start',
                    }}
                  >
                    {opt.latex ? (
                      <MathBlock latex={opt.latex} />
                    ) : (
                      <MathText text={opt.text ?? ''} />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
