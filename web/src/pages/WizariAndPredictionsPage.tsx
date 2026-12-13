import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  BarChart3,
  BookMarked,
  Bookmark,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Filter,
  FileDown,
  Printer,
  Lightbulb,
} from 'lucide-react';
import { ALL_QUESTIONS, WIZARI_ANALYTICS_2015_2026 } from '../data/questions';
import { CHAPTERS } from '../data/chapters';
import { DiagramArt } from '../components/diagrams/DiagramArt';
import { MathText } from '../components/MathText';
import { playClick, playCorrect, playWrong } from '../utils/soundEngine';
import { ChapterId, QuizQuestion, UserProgress } from '../types';

interface Props {
  initialTab?: 'analytics' | 'predictions' | 'bank';
  initialChapter?: ChapterId | 'all';
  progress: UserProgress;
  onToggleBookmark: (qId: string) => void;
  onRecordWrong: (qId: string, isWrong: boolean) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

function resolveChapterFilter(ch?: ChapterId | 'all'): ChapterId | 0 {
  if (!ch || ch === 'all') return 0;
  return ch;
}

export const WizariAndPredictionsPage: React.FC<Props> = ({
  initialTab = 'predictions',
  initialChapter,
  progress,
  onToggleBookmark,
  onRecordWrong,
}) => {
  const soundEnabled = progress.soundEnabled ?? true;
  const [tab, setTab] = useState<'analytics' | 'predictions' | 'bank'>(initialTab);
  const [chFilter, setChFilter] = useState<ChapterId | 0>(() =>
    resolveChapterFilter(initialChapter)
  );
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [exportToast, setExportToast] = useState<string | null>(null);

  // Sync internal chapter filter whenever deep-linked from a chapter/lesson
  useEffect(() => {
    if (initialChapter === undefined) return;
    setChFilter(resolveChapterFilter(initialChapter));
    setOnlyBookmarked(false);
    setOnlyWrong(false);
    if (tab === 'analytics') {
      setTab('bank');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialChapter]);

  const predictedCount = useMemo(
    () => ALL_QUESTIONS.filter((q) => q.isPredicted2026_2027).length,
    []
  );
  const bankCount = useMemo(
    () => ALL_QUESTIONS.filter((q) => !q.isPredicted2026_2027).length,
    []
  );
  const totalQuestionsCount = ALL_QUESTIONS.length;

  const questions = useMemo(() => {
    return ALL_QUESTIONS.filter((q) => {
      if (tab === 'predictions' && !q.isPredicted2026_2027) return false;
      if (tab === 'bank' && q.isPredicted2026_2027) return false;
      if (chFilter !== 0 && q.chapterId !== chFilter) return false;
      if (onlyBookmarked && !progress.bookmarkedQuestions.includes(q.id)) return false;
      if (onlyWrong && !progress.wrongQuestionIds.includes(q.id)) return false;
      return true;
    });
  }, [tab, chFilter, onlyBookmarked, onlyWrong, progress.bookmarkedQuestions, progress.wrongQuestionIds]);

  const handleSelect = (q: QuizQuestion, optIdx: number) => {
    const isCorrect = optIdx === q.correctIndex;
    if (isCorrect) {
      playCorrect(soundEnabled);
    } else {
      playWrong(soundEnabled);
    }
    setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
    onRecordWrong(q.id, !isCorrect);
  };

  const handleExportPredictionsPdf = useCallback(async () => {
    playClick(soundEnabled);
    try {
      if (window.fizyaDesktop?.exportPdf) {
        const res = await window.fizyaDesktop.exportPdf('fizya12-predictions-2026-2027.pdf');
        if (res?.ok) {
          setExportToast('لیستی پرسیارە پێشبینیکراوەکانی ٢٠٢٦–٢٠٢٧ بە سەرکەوتوویی وەک PDF پاشەکەوت کرا!');
          window.setTimeout(() => setExportToast(null), 4000);
        }
        return;
      }
    } catch {
      // Fallback to browser print
    }
    window.print();
  }, [soundEnabled]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Executive Header & Live Bank Summary Bar */}
      <div
        className="card"
        style={{
          padding: '22px 24px',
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
            <h1 style={{ fontSize: 22 }}>بانکی پرسیارە وزارییەکان و پێشبینییەکانی ٢٠٢٦–٢٠٢٧</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 4 }}>
              تەواوی پرسیارە شیکارکراوەکانی بەشەکانی ١ تا ٧ بە هەنگاوی ورد و ڕوون — بە بێ پێویستی بە مامۆستا یان مەلزەمە.
            </p>
          </div>

          <div className="tabs-bar no-print" style={{ marginBottom: 0, padding: 5 }}>
            <button
              type="button"
              className={`tab-btn ${tab === 'predictions' ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                playClick(soundEnabled);
                setTab('predictions');
              }}
            >
              <Sparkles size={15} /> پێشبینی ٢٠٢٦–٢٠٢٧ ({predictedCount})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'bank' ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                playClick(soundEnabled);
                setTab('bank');
              }}
            >
              <BookMarked size={15} /> بانکی وزاری ({bankCount})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'analytics' ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                playClick(soundEnabled);
                setTab('analytics');
              }}
            >
              <BarChart3 size={15} /> ئامار و دابەشبوون
            </button>
          </div>
        </div>

        {/* Transparent Live Counts Summary Bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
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
              کۆی گشتی بانکی پرسیارەکان
            </div>
            <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
              {totalQuestionsCount}{' '}
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                پرسیاری شیکارکراو
              </span>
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
              وزاری (٢٠١٥–٢٠٢٦)
            </div>
            <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--accent)', marginTop: 2 }}>
              {bankCount}{' '}
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                پرسیار
              </span>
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
              پێشبینی ٢٠٢٦–٢٠٢٧
            </div>
            <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--accent-gold)', marginTop: 2 }}>
              {predictedCount}{' '}
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                پرسیار (١٠٠ نمرە)
              </span>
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
              تۆماری تایبەتی خۆت
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginTop: 6 }}>
              {progress.bookmarkedQuestions.length} نیشانەکراو{' '}
              <span style={{ opacity: 0.35 }}>•</span>{' '}
              <span style={{ color: progress.wrongQuestionIds.length > 0 ? 'var(--accent-rose)' : 'var(--accent-emerald)' }}>
                {progress.wrongQuestionIds.length} هەڵە
              </span>
            </div>
          </div>
        </div>
      </div>

      {exportToast && (
        <div className="callout callout-emerald no-print" style={{ margin: 0 }}>
          {exportToast}
        </div>
      )}

      {tab === 'analytics' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Chapter Mark Distribution Bar Chart */}
          <div className="card" style={{ padding: '22px 24px' }}>
            <h2 style={{ fontSize: 18, marginBottom: 16 }}>
              دابەشبوونی ١٠٠ نمرەکەی وزاری بەسەر بەشەکانی ١ تا ٧ (بێ بەشە تەرککراوەکان)
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              {WIZARI_ANALYTICS_2015_2026.chapterWeights.map((cw) => (
                <div key={cw.ch}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 14,
                      marginBottom: 6,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <strong>{cw.name}</strong>
                    <span style={{ color: cw.color, fontWeight: 800 }}>
                      {cw.marks} نمرە (~{cw.avgQ} پرسیار — <span dir="ltr">{cw.pct}%</span>)
                    </span>
                  </div>
                  <div className="progress-track" style={{ height: 12 }}>
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.min(100, cw.pct * 3.8)}%`, background: cw.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Question Style Split */}
          <div className="grid-2">
            <div className="card" style={{ padding: '22px 24px' }}>
              <h3 style={{ fontSize: 16.5, marginBottom: 14 }}>شێوازی پرسیارە وزارییەکان (پۆلێنکردن)</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
                {WIZARI_ANALYTICS_2015_2026.questionTypeSplit.map((qt, i) => (
                  <div key={i}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 13.5,
                        marginBottom: 5,
                      }}
                    >
                      <span>{qt.label}</span>
                      <strong dir="ltr" style={{ color: qt.color }}>
                        {qt.pct}%
                      </strong>
                    </div>
                    <div className="progress-track" style={{ height: 10 }}>
                      <div className="progress-fill" style={{ width: `${qt.pct}%`, background: qt.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ padding: '22px 24px' }}>
              <h3 style={{ fontSize: 16.5, marginBottom: 14, color: 'var(--accent-gold)' }}>
                گرنگترین ستراتیژییەکان بۆ مسۆگەرکردنی نمرەی ١٠٠ لە ٢٠٢٦–٢٠٢٧
              </h3>
              <ul
                style={{
                  paddingRight: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  fontSize: 13.5,
                  lineHeight: 1.8,
                }}
              >
                {WIZARI_ANALYTICS_2015_2026.topTrends2026_2027.map((tr, i) => (
                  <li key={i}>
                    <MathText text={tr} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Filter & Action Toolbar */}
          <div
            className="no-print"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              alignItems: 'center',
            }}
          >
            <div className="tabs-bar" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={`tab-btn ${chFilter === 0 ? 'active' : ''}`}
                onClick={() => {
                  playClick(soundEnabled);
                  setChFilter(0);
                }}
              >
                هەموو ({questions.length})
              </button>
              {CHAPTERS.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  className={`tab-btn ${chFilter === ch.id ? 'active' : ''}`}
                  onClick={() => {
                    playClick(soundEnabled);
                    setChFilter(ch.id);
                  }}
                >
                  {ch.numberLabel}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {tab === 'predictions' && (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleExportPredictionsPdf}
                  >
                    <FileDown size={15} /> دەرهێنانی پێشبینییەکان بە PDF (A4)
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      playClick(soundEnabled);
                      window.print();
                    }}
                  >
                    <Printer size={15} /> چاپکردن
                  </button>
                </>
              )}
              <button
                type="button"
                className={`btn ${onlyBookmarked ? 'btn-gold' : 'btn-ghost'}`}
                onClick={() => {
                  playClick(soundEnabled);
                  setOnlyBookmarked((b) => !b);
                }}
              >
                <Bookmark size={14} /> نیشانەکراوەکان
              </button>
              <button
                type="button"
                className={`btn ${onlyWrong ? 'btn-rose' : 'btn-ghost'}`}
                onClick={() => {
                  playClick(soundEnabled);
                  setOnlyWrong((b) => !b);
                }}
              >
                <Filter size={14} /> هەڵەکانی پێشووم ({progress.wrongQuestionIds.length})
              </button>
            </div>
          </div>

          {questions.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 48 }}>
              <p style={{ fontSize: 15, color: 'var(--text-secondary)', marginBottom: 14 }}>
                هیچ پرسیارێک لەم فلتەرەدا نەدۆزرایەوە.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  playClick(soundEnabled);
                  setChFilter(0);
                  setOnlyBookmarked(false);
                  setOnlyWrong(false);
                }}
              >
                سڕینەوەی فلتەرەکان
              </button>
            </div>
          ) : (
            /* Premium Workbook Question Cards */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {questions.map((q, qIndex) => {
                const picked = answers[q.id];
                const isBookmarked = progress.bookmarkedQuestions.includes(q.id);
                return (
                  <article
                    key={q.id}
                    className="card"
                    style={{
                      padding: '22px 26px',
                      borderColor: q.isPredicted2026_2027
                        ? 'rgba(251, 191, 36, 0.3)'
                        : 'var(--border)',
                      breakInside: 'avoid',
                      pageBreakInside: 'avoid',
                    }}
                  >
                    {/* Restrained Executive Metadata Header */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                        paddingBottom: 12,
                        marginBottom: 14,
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          gap: 8,
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          fontSize: 12.5,
                          color: 'var(--text-secondary)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        <span
                          dir="ltr"
                          style={{
                            padding: '2px 9px',
                            borderRadius: 8,
                            fontWeight: 800,
                            fontSize: 12,
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border-strong)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          #{qIndex + 1}
                        </span>
                        <span
                          style={{
                            fontWeight: 700,
                            color: q.isPredicted2026_2027
                              ? 'var(--accent-gold)'
                              : 'var(--accent)',
                          }}
                        >
                          {q.yearTag}
                        </span>
                        <span style={{ opacity: 0.35 }}>•</span>
                        <span>
                          بەشی {q.chapterId} ({q.sectionId})
                        </span>
                        <span style={{ opacity: 0.35 }}>•</span>
                        <span>{q.difficulty}</span>
                        {q.predictionProbability && (
                          <>
                            <span style={{ opacity: 0.35 }}>•</span>
                            <span style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>
                              ئەگەری هاتنەوە: <span dir="ltr">{q.predictionProbability}%</span>
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        className={`btn no-print ${isBookmarked ? 'btn-gold' : 'btn-ghost'}`}
                        style={{ padding: '5px 11px', fontSize: 12 }}
                        onClick={() => {
                          playClick(soundEnabled);
                          onToggleBookmark(q.id);
                        }}
                      >
                        <Bookmark size={14} /> {isBookmarked ? 'هەڵگیراوە' : 'نیشانەکردن'}
                      </button>
                    </div>

                    {q.predictionReason && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 9,
                          padding: '10px 14px',
                          borderRadius: 12,
                          background: 'var(--bg-input)',
                          borderRight: '3px solid var(--accent-gold)',
                          borderTop: '1px solid var(--border)',
                          borderLeft: '1px solid var(--border)',
                          borderBottom: '1px solid var(--border)',
                          fontSize: 13,
                          lineHeight: 1.75,
                          marginBottom: 14,
                        }}
                      >
                        <Lightbulb size={16} color="var(--accent-gold)" style={{ marginTop: 3, flexShrink: 0 }} />
                        <div>
                          <strong style={{ color: 'var(--accent-gold)' }}>هۆکاری پێشبینی ٢٠٢٦–٢٠٢٧: </strong>
                          <MathText text={q.predictionReason} />
                        </div>
                      </div>
                    )}

                    {q.diagramId && (
                      <div className="diagram-canvas-wrap" style={{ maxWidth: 540, margin: '0 auto 16px' }}>
                        <DiagramArt id={q.diagramId} />
                      </div>
                    )}

                    {/* Spacious Question Stem */}
                    <p
                      style={{
                        fontSize: 16,
                        fontWeight: 700,
                        marginBottom: 16,
                        lineHeight: 1.88,
                        color: 'var(--text-primary)',
                      }}
                    >
                      <MathText text={q.question} />
                    </p>

                    {/* Clean 2-Column Options */}
                    <div className="grid-2" style={{ gap: 12 }}>
                      {q.options.map((opt, idx) => {
                        const chosen = picked === idx;
                        const isCorrect = idx === q.correctIndex;
                        let bg = 'var(--bg-input)';
                        let border = 'var(--border)';
                        if (picked !== undefined) {
                          if (isCorrect) {
                            bg = 'rgba(52,211,153,0.14)';
                            border = 'var(--accent-emerald)';
                          } else if (chosen) {
                            bg = 'rgba(251,113,133,0.14)';
                            border = 'var(--accent-rose)';
                          }
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSelect(q, idx)}
                            style={{
                              textAlign: 'right',
                              padding: '13px 16px',
                              borderRadius: 12,
                              background: bg,
                              border: `1.5px solid ${border}`,
                              fontSize: 14.5,
                              lineHeight: 1.7,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 11,
                              transition: 'border-color 0.15s ease, background 0.15s ease',
                            }}
                          >
                            <span
                              dir="ltr"
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: 8,
                                background:
                                  picked !== undefined && isCorrect
                                    ? 'var(--accent-emerald)'
                                    : picked !== undefined && chosen
                                      ? 'var(--accent-rose)'
                                      : 'var(--bg-elevated)',
                                color:
                                  picked !== undefined && (isCorrect || chosen)
                                    ? '#090e1a'
                                    : 'var(--text-primary)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800,
                                fontSize: 12.5,
                                flexShrink: 0,
                              }}
                            >
                              {LETTERS[idx]}
                            </span>
                            <span style={{ flex: 1 }}>
                              <MathText text={opt} />
                            </span>
                            {picked !== undefined && isCorrect && (
                              <CheckCircle2 size={18} color="var(--accent-emerald)" />
                            )}
                            {picked !== undefined && chosen && !isCorrect && (
                              <XCircle size={18} color="var(--accent-rose)" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Premium Workbook Step-by-Step Solution Reveal */}
                    {picked !== undefined && (
                      <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div
                          style={{
                            padding: '16px 18px',
                            borderRadius: 14,
                            background: 'var(--bg-input)',
                            border: '1px solid rgba(52, 211, 153, 0.35)',
                            borderRight: '4px solid var(--accent-emerald)',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: 10,
                              flexWrap: 'wrap',
                              gap: 8,
                            }}
                          >
                            <strong style={{ fontSize: 14, color: 'var(--accent-emerald)' }}>
                              شیکاری هەنگاو بە هەنگاو
                            </strong>
                            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                              وەڵامی ڕاست: <strong dir="ltr">{LETTERS[q.correctIndex]}</strong>
                            </span>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {q.solutionSteps.map((st, si) => (
                              <div
                                key={si}
                                style={{
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  gap: 10,
                                  fontSize: 14,
                                  lineHeight: 1.82,
                                }}
                              >
                                <span
                                  dir="ltr"
                                  style={{
                                    minWidth: 22,
                                    height: 22,
                                    borderRadius: 99,
                                    background: 'rgba(52, 211, 153, 0.16)',
                                    color: 'var(--accent-emerald)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: 11.5,
                                    fontWeight: 800,
                                    marginTop: 4,
                                    flexShrink: 0,
                                  }}
                                >
                                  {si + 1}
                                </span>
                                <div style={{ flex: 1 }}>
                                  <MathText text={st} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {q.trapWarning && (
                          <div
                            style={{
                              padding: '10px 14px',
                              borderRadius: 12,
                              background: 'var(--bg-input)',
                              border: '1px solid rgba(251, 113, 133, 0.35)',
                              borderRight: '4px solid var(--accent-rose)',
                              fontSize: 13.5,
                              lineHeight: 1.75,
                              display: 'flex',
                              gap: 10,
                              alignItems: 'flex-start',
                            }}
                          >
                            <AlertTriangle
                              size={16}
                              color="var(--accent-rose)"
                              style={{ marginTop: 4, flexShrink: 0 }}
                            />
                            <div>
                              <strong style={{ color: 'var(--accent-rose)' }}>تەڵەی وزاری: </strong>
                              <MathText text={q.trapWarning} />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
