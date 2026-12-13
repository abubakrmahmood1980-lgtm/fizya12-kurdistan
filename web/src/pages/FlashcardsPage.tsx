import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  CheckCircle2,
  Zap,
  Keyboard,
  Trophy,
} from 'lucide-react';
import { FLASHCARDS } from '../data/flashcards';
import { CHAPTERS } from '../data/chapters';
import { DiagramArt } from '../components/diagrams/DiagramArt';
import { MathBlock, MathText } from '../components/MathText';
import { SpeedBlitzGame } from '../components/SpeedBlitzGame';
import { playClick, playCorrect, playFlip } from '../utils/soundEngine';
import { ChapterId, FlashcardCategory, UserProgress } from '../types';

interface FlashcardsPageProps {
  progress: UserProgress;
  onRateCard: (cardId: string, rating: 1 | 2 | 3 | 4) => void;
  onFinishBlitz?: (score: number, xpEarned: number) => void;
  initialChapter?: ChapterId | 'all';
}

const CAT_LABELS: Record<FlashcardCategory | 'all' | 'due', string> = {
  all: 'هەموو کارتەکان',
  due: 'کاتی پێداچوونەوە',
  diagram: 'وێنەیی',
  definition: 'پێناسەکان',
  formula: 'یاسا و ڕێژەکان',
  unit: 'یەکە هاوتاکان',
  trap: 'تەڵە وزارییەکان',
};

const KBD_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 22,
  padding: '1px 6px',
  borderRadius: 6,
  fontSize: 11,
  fontWeight: 700,
  fontFamily: 'monospace',
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border-strong)',
  color: 'var(--text-primary)',
};

function resolveChapterFilter(ch?: ChapterId | 'all'): ChapterId | 0 {
  if (!ch || ch === 'all') return 0;
  return ch;
}

export const FlashcardsPage: React.FC<FlashcardsPageProps> = ({
  progress,
  onRateCard,
  onFinishBlitz,
  initialChapter,
}) => {
  const soundEnabled = progress.soundEnabled ?? true;

  const [mode, setMode] = useState<'flashcards' | 'blitz'>('flashcards');
  const [cat, setCat] = useState<FlashcardCategory | 'all' | 'due'>('all');
  const [chFilter, setChFilter] = useState<ChapterId | 0>(() =>
    resolveChapterFilter(initialChapter)
  );
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Sync internal chapter filter whenever deep-linked from a lesson section
  useEffect(() => {
    if (initialChapter === undefined) return;
    setChFilter(resolveChapterFilter(initialChapter));
    setCat('all');
    setIdx(0);
    setFlipped(false);
    setMode('flashcards');
  }, [initialChapter]);

  // Dynamic live totals & per-category breakdown scoped to selected chapter
  const stats = useMemo(() => {
    const now = Date.now();
    const scoped =
      chFilter === 0 ? FLASHCARDS : FLASHCARDS.filter((c) => c.chapterId === chFilter);

    const byCat: Record<FlashcardCategory, number> = {
      diagram: 0,
      definition: 0,
      formula: 0,
      unit: 0,
      trap: 0,
    };
    let due = 0;
    let mastered = 0;

    for (const c of scoped) {
      byCat[c.category] = (byCat[c.category] || 0) + 1;
      const st = progress.cardStates[c.id];
      if (!st || st.nextReview <= now) due++;
      if (st && st.repetitions >= 2) mastered++;
    }

    const totalMastered = FLASHCARDS.filter(
      (c) => (progress.cardStates[c.id]?.repetitions ?? 0) >= 2
    ).length;

    return {
      totalAll: FLASHCARDS.length,
      scopedTotal: scoped.length,
      due,
      mastered,
      totalMastered,
      byCat,
    };
  }, [chFilter, progress.cardStates]);

  const deck = useMemo(() => {
    const now = Date.now();
    return FLASHCARDS.filter((c) => {
      if (chFilter !== 0 && c.chapterId !== chFilter) return false;
      if (cat === 'all') return true;
      if (cat === 'due') {
        const st = progress.cardStates[c.id];
        return !st || st.nextReview <= now;
      }
      return c.category === cat;
    });
  }, [cat, chFilter, progress.cardStates]);

  const safeIdx = deck.length > 0 ? ((idx % deck.length) + deck.length) % deck.length : 0;
  const card = deck[safeIdx];
  const cardState = card ? progress.cardStates[card.id] : undefined;

  const getCategoryCount = (k: FlashcardCategory | 'all' | 'due'): number => {
    if (k === 'all') return stats.scopedTotal;
    if (k === 'due') return stats.due;
    return stats.byCat[k];
  };

  const handleFlip = useCallback(() => {
    playFlip(soundEnabled);
    setFlipped((f) => !f);
  }, [soundEnabled]);

  const handleNext = useCallback(() => {
    if (deck.length === 0) return;
    playClick(soundEnabled);
    setFlipped(false);
    setIdx((i) => (i + 1) % deck.length);
  }, [deck.length, soundEnabled]);

  const handlePrev = useCallback(() => {
    if (deck.length === 0) return;
    playClick(soundEnabled);
    setFlipped(false);
    setIdx((i) => (i - 1 + deck.length) % deck.length);
  }, [deck.length, soundEnabled]);

  const handleRate = useCallback(
    (rating: 1 | 2 | 3 | 4) => {
      if (!card) return;
      if (rating >= 3) {
        playCorrect(soundEnabled);
      } else {
        playClick(soundEnabled);
      }
      onRateCard(card.id, rating);
      setFlipped(false);
      window.setTimeout(() => {
        setIdx((i) => (i + 1) % Math.max(1, deck.length));
      }, 150);
    },
    [card, deck.length, onRateCard, soundEnabled]
  );

  // Keyboard shortcuts for Flashcards mode
  useEffect(() => {
    if (mode !== 'flashcards' || !card) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        handleFlip();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handlePrev();
      } else if (flipped && (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')) {
        e.preventDefault();
        handleRate(Number(e.key) as 1 | 2 | 3 | 4);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, card, flipped, handleFlip, handleNext, handlePrev, handleRate]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        maxWidth: 1020,
        margin: '0 auto',
      }}
    >
      {/* Calm Executive Header + Mode Switcher */}
      <div
        className="card"
        style={{
          padding: '20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div>
            <h1 style={{ fontSize: 22, display: 'flex', alignItems: 'center', gap: 10 }}>
              {mode === 'flashcards' ? (
                <>
                  <Layers size={22} color="var(--accent)" /> فلاش کارتی زیرەک (سیستەمی SM-2)
                </>
              ) : (
                <>
                  <Zap size={22} color="var(--accent-gold)" /> چالێنجی خێرایی ٦٠ چرکە (Speed Blitz)
                </>
              )}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 4 }}>
              {mode === 'flashcards'
                ? 'دووبارەکردنەوەی مەوداداری زانستی بۆ جێگیرکردنی پێناسە، یاسا، یەکە هاوتاکان، وێنە HDکان و تەڵە وزارییەکان.'
                : 'خێرایی وەبیرهێنانەوەت لە یەکە هاوتاکان و تەڵە وزارییەکاندا لە ٦٠ چرکەدا تاقی بکەرەوە.'}
            </p>
          </div>

          <div className="tabs-bar" style={{ marginBottom: 0, padding: 5, alignItems: 'center' }}>
            <button
              type="button"
              className={`tab-btn ${mode === 'flashcards' ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
              onClick={() => {
                playClick(soundEnabled);
                setMode('flashcards');
              }}
            >
              <Layers size={15} /> فلاش کارت (SM-2)
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'blitz' ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
              onClick={() => {
                playClick(soundEnabled);
                setMode('blitz');
              }}
            >
              <Zap size={15} /> Speed Blitz ٦٠ چرکە
              {(progress.blitzHighScore ?? 0) > 0 && (
                <span
                  dir="ltr"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '1px 7px',
                    borderRadius: 99,
                    background: 'rgba(251, 191, 36, 0.16)',
                    color: 'var(--accent-gold)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  <Trophy size={11} /> {progress.blitzHighScore}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Calm Live Summary Bar (Tabular Numerals, No Pill Soup) */}
        {mode === 'flashcards' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 10,
              paddingTop: 14,
              borderTop: '1px solid var(--border)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                کۆی کارتەکان (بەشی ١–٧)
              </div>
              <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
                {stats.totalAll} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>کارت</span>
              </div>
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                کاتی پێداچوونەوە ({chFilter === 0 ? 'هەموو' : `بەشی ${chFilter}`})
              </div>
              <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--accent-gold)', marginTop: 2 }}>
                {stats.due} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>کارت</span>
              </div>
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                جێگیرکراو (٢+ پێداچوونەوە)
              </div>
              <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--accent-emerald)', marginTop: 2 }}>
                {stats.totalMastered} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>لە {stats.totalAll}</span>
              </div>
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                فلتەری چالاک
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--accent)', marginTop: 5 }}>
                {chFilter === 0 ? 'هەموو بەشەکان' : `بەشی ${chFilter}`} • {deck.length} کارت
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= SPEED BLITZ 60s MODE ================= */}
      {mode === 'blitz' ? (
        <SpeedBlitzGame
          soundEnabled={soundEnabled}
          highScore={progress.blitzHighScore ?? 0}
          onFinishBlitz={(s, xp) => onFinishBlitz?.(s, xp)}
        />
      ) : (
        /* ================= SM-2 SMART FLASHCARDS MODE ================= */
        <>
          {/* Refined Filter Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Chapter Filter Bar */}
            <div className="tabs-bar" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={`tab-btn ${chFilter === 0 ? 'active' : ''}`}
                onClick={() => {
                  playClick(soundEnabled);
                  setChFilter(0);
                  setIdx(0);
                  setFlipped(false);
                }}
              >
                هەموو بەشەکان ({stats.totalAll})
              </button>
              {CHAPTERS.map((ch) => {
                const count = FLASHCARDS.filter((c) => c.chapterId === ch.id).length;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    className={`tab-btn ${chFilter === ch.id ? 'active' : ''}`}
                    onClick={() => {
                      playClick(soundEnabled);
                      setChFilter(ch.id);
                      setIdx(0);
                      setFlipped(false);
                    }}
                  >
                    {ch.numberLabel}
                    <span style={{ opacity: 0.72, fontSize: 11.5, marginRight: 5 }}>({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Category Breakdown Filter Row */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 7,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {(Object.keys(CAT_LABELS) as (FlashcardCategory | 'all' | 'due')[]).map((k) => {
                const active = cat === k;
                const count = getCategoryCount(k);
                return (
                  <button
                    key={k}
                    type="button"
                    className={`btn ${active ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ padding: '7px 13px', fontSize: 13 }}
                    onClick={() => {
                      playClick(soundEnabled);
                      setCat(k);
                      setIdx(0);
                      setFlipped(false);
                    }}
                  >
                    <span>{CAT_LABELS[k]}</span>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        padding: '1px 7px',
                        borderRadius: 99,
                        background: active
                          ? 'rgba(255, 255, 255, 0.2)'
                          : 'var(--bg-input)',
                        color: active ? '#ffffff' : 'var(--text-muted)',
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {!card ? (
            <div className="card" style={{ textAlign: 'center', padding: 52 }}>
              <CheckCircle2 size={46} color="var(--accent-emerald)" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: 17.5 }}>ئافەرین! هەموو کارتەکانی ئەم فلتەرەت پێداچوونەوە کردووە.</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 6 }}>
                دەتوانیت بگەڕێیتەوە سەر هەموو کارتەکان یان بەشێکی تر هەڵبژێریت.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: 16 }}
                onClick={() => {
                  playClick(soundEnabled);
                  setCat('all');
                  setChFilter(0);
                }}
              >
                نیشاندانی هەموو کارتەکان ({stats.totalAll})
              </button>
            </div>
          ) : (
            <>
              {/* Calm Deck Position Strip */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  flexWrap: 'wrap',
                  gap: 8,
                  padding: '0 4px',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    کارت {safeIdx + 1} لە {deck.length}
                  </strong>
                  <span style={{ opacity: 0.4 }}>•</span>
                  <span>
                    بەشی {card.chapterId} — کەرتی {card.sectionId}
                  </span>
                </div>
                {card.frequencyTag && (
                  <span className="pill" style={{ fontSize: 11.5 }}>
                    {card.frequencyTag}
                  </span>
                )}
              </div>

              {/* 3D Flip Card Stage */}
              <div
                className="flashcard-stage"
                style={{ minHeight: card.diagramId ? 520 : 360, cursor: 'pointer' }}
                onClick={handleFlip}
              >
                <div
                  className={`flashcard-inner ${flipped ? 'flipped' : ''}`}
                  style={{ minHeight: card.diagramId ? 520 : 360 }}
                >
                  {/* FRONT */}
                  <div className="flashcard-face" style={{ padding: '26px 30px' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingBottom: 12,
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--accent)' }}>
                        {CAT_LABELS[card.category]} — پرسیار
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        کلیک بکە یان Space داگرە بۆ بینینی وەڵام
                      </span>
                    </div>

                    <div
                      style={{
                        margin: '18px 0',
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        gap: 16,
                      }}
                    >
                      {card.diagramId && (
                        <div className="diagram-canvas-wrap" style={{ maxWidth: 480, width: '100%', margin: '0 auto' }}>
                          <DiagramArt id={card.diagramId} hideLabels />
                        </div>
                      )}
                      <div style={{ fontSize: 18.5, fontWeight: 700, textAlign: 'center', lineHeight: 1.8 }}>
                        <MathText text={card.front} />
                      </div>
                      {card.frontLatex && <MathBlock latex={card.frontLatex} display />}
                      {card.hint && (
                        <div
                          style={{
                            fontSize: 13,
                            color: 'var(--accent-gold)',
                            textAlign: 'center',
                            padding: '6px 14px',
                            borderRadius: 10,
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border)',
                            alignSelf: 'center',
                          }}
                        >
                          سەرەداو: <MathText text={card.hint} />
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <span className="btn btn-secondary">
                        <RotateCw size={15} /> هەڵگەڕاندنەوەی کارت
                      </span>
                    </div>
                  </div>

                  {/* BACK */}
                  <div className="flashcard-face flashcard-back" style={{ padding: '26px 30px' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingBottom: 12,
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 12.5,
                          fontWeight: 700,
                          color: 'var(--accent-emerald)',
                        }}
                      >
                        <Sparkles size={14} /> وەڵامی تەواو
                      </span>
                      {cardState && (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          پێداچوونەوەی پێشوو: {cardState.repetitions} جار
                        </span>
                      )}
                    </div>

                    <div
                      style={{
                        margin: '18px 0',
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        gap: 16,
                      }}
                    >
                      {card.diagramId && (
                        <div className="diagram-canvas-wrap" style={{ maxWidth: 480, width: '100%', margin: '0 auto' }}>
                          <DiagramArt id={card.diagramId} hideLabels={false} />
                        </div>
                      )}
                      <div style={{ fontSize: 17.5, fontWeight: 700, textAlign: 'center', lineHeight: 1.88 }}>
                        <MathText text={card.back} />
                      </div>
                      {card.backLatex && <MathBlock latex={card.backLatex} display />}
                    </div>

                    <div style={{ fontSize: 12.5, textAlign: 'center', color: 'var(--text-secondary)' }}>
                      ئاستی بیرکەوتنەوەت لە خوارەوە هەڵبژێرە یان ژمارە (١ تا ٤) لەسەر کیبۆرد داگرە:
                    </div>
                  </div>
                </div>
              </div>

              {/* Navigation & Rating Controls */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <button type="button" className="btn btn-ghost" onClick={handlePrev}>
                  <ChevronRight size={17} /> کارتی پێشوو
                </button>

                {flipped ? (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <button type="button" className="btn btn-rose" onClick={() => handleRate(1)}>
                      <span dir="ltr" style={KBD_STYLE}>1</span> دیسان (٣٠ خولەک)
                    </button>
                    <button type="button" className="btn btn-gold" onClick={() => handleRate(2)}>
                      <span dir="ltr" style={KBD_STYLE}>2</span> قورس (١ ڕۆژ)
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => handleRate(3)}>
                      <span dir="ltr" style={KBD_STYLE}>3</span> باش (٤ ڕۆژ)
                    </button>
                    <button type="button" className="btn btn-emerald" onClick={() => handleRate(4)}>
                      <span dir="ltr" style={KBD_STYLE}>4</span> ئاسان (٧ ڕۆژ)
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={handleFlip}>
                    پیشاندانی وەڵام <span dir="ltr" style={KBD_STYLE}>Space</span>
                  </button>
                )}

                <button type="button" className="btn btn-ghost" onClick={handleNext}>
                  کارتی داهاتوو <ChevronLeft size={17} />
                </button>
              </div>

              {/* Compact Keyboard Shortcuts Bar */}
              <div
                style={{
                  padding: '10px 16px',
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 18,
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--accent)', fontWeight: 700 }}>
                  <Keyboard size={14} /> قەدبڕەکانی کیبۆرد:
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span dir="ltr" style={KBD_STYLE}>Space</span> هەڵگەڕاندنەوە
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span dir="ltr" style={KBD_STYLE}>1</span>–<span dir="ltr" style={KBD_STYLE}>4</span> هەڵسەنگاندن
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span dir="ltr" style={KBD_STYLE}>←</span> داهاتوو / <span dir="ltr" style={KBD_STYLE}>→</span> پێشوو
                </span>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};
