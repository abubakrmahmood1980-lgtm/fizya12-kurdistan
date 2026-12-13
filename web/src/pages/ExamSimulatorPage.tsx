import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Clock,
  Flag,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Play,
  SlidersHorizontal,
  ShieldAlert,
  Printer,
  FileDown,
  Sparkles,
  ArrowRight,
  CheckSquare,
  Square,
  FileText,
} from 'lucide-react';
import { ALL_QUESTIONS } from '../data/questions';
import { PREDICTED_2026_2027 } from '../data/predicted2026_2027';
import { CHAPTERS } from '../data/chapters';
import { DiagramArt } from '../components/diagrams/DiagramArt';
import { MathText } from '../components/MathText';
import { playClick, playCorrect, playLevelUp, playWrong } from '../utils/soundEngine';
import { ChapterId, ExamHistoryItem, QuizQuestion, UserProgress } from '../types';

interface ExamPageProps {
  progress: UserProgress;
  onFinishExam: (result: ExamHistoryItem, wrongIds: string[]) => void;
}

type DifficultyFilter = 'all' | 'ئاسان' | 'مامناوەند' | 'سەخت';
type CategoryFilter = 'all' | 'diagram' | 'calculation' | 'concept' | 'unit';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

// Official KRG Grade 12 post-omission (Ch 1-7) 50-question blueprint weights
const WIZARI_WEIGHTS: Record<ChapterId, number> = {
  1: 7,
  2: 7,
  3: 7,
  4: 7,
  5: 7,
  6: 11,
  7: 4,
};

const ALL_CHAPTER_IDS: ChapterId[] = [1, 2, 3, 4, 5, 6, 7];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildWeightedWizari50(pool: QuizQuestion[]): QuizQuestion[] {
  const picked: QuizQuestion[] = [];
  const usedIds = new Set<string>();

  for (const ch of ALL_CHAPTER_IDS) {
    const target = WIZARI_WEIGHTS[ch];
    const chPool = shuffleArray(pool.filter((q) => q.chapterId === ch));
    for (const q of chPool.slice(0, target)) {
      picked.push(q);
      usedIds.add(q.id);
    }
  }

  if (picked.length < 50) {
    const remaining = shuffleArray(pool.filter((q) => !usedIds.has(q.id)));
    for (const q of remaining.slice(0, 50 - picked.length)) {
      picked.push(q);
      usedIds.add(q.id);
    }
  }

  return shuffleArray(picked);
}

function matchesCategoryFilter(q: QuizQuestion, cat: CategoryFilter): boolean {
  if (cat === 'all') return true;
  if (cat === 'diagram') {
    return q.category === 'diagram' || q.category === 'graph' || Boolean(q.diagramId);
  }
  return q.category === cat;
}

export const ExamSimulatorPage: React.FC<ExamPageProps> = ({ progress, onFinishExam }) => {
  const soundEnabled = progress.soundEnabled ?? true;

  const [phase, setPhase] = useState<'setup' | 'running' | 'review' | 'print-blank'>('setup');
  const [modeTitle, setModeTitle] = useState('');
  const [examQs, setExamQs] = useState<QuizQuestion[]>([]);
  const [curIdx, setCurIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [lastResult, setLastResult] = useState<ExamHistoryItem | null>(null);
  const [reviewOnlyWrong, setReviewOnlyWrong] = useState(false);

  // Blank Predicted Sheet Print Options
  const [includeAnswerKeyOnBlank, setIncludeAnswerKeyOnBlank] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  // Custom Exam Builder State
  const [customChapters, setCustomChapters] = useState<ChapterId[]>([...ALL_CHAPTER_IDS]);
  const [customCount, setCustomCount] = useState<number>(20);
  const [customDifficulty, setCustomDifficulty] = useState<DifficultyFilter>('all');
  const [customCategory, setCustomCategory] = useState<CategoryFilter>('all');
  const [customMinutes, setCustomMinutes] = useState<number>(45);

  // Refs to guarantee timer auto-submit grades latest answers cleanly
  const answersRef = useRef<Record<string, number>>({});
  const examQsRef = useRef<QuizQuestion[]>([]);
  const modeTitleRef = useRef<string>('');
  const submittedRef = useRef<boolean>(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    examQsRef.current = examQs;
  }, [examQs]);

  useEffect(() => {
    modeTitleRef.current = modeTitle;
  }, [modeTitle]);

  const customMatchingPool = useMemo(() => {
    return ALL_QUESTIONS.filter((q) => {
      if (!customChapters.includes(q.chapterId)) return false;
      if (customDifficulty !== 'all' && q.difficulty !== customDifficulty) return false;
      if (!matchesCategoryFilter(q, customCategory)) return false;
      return true;
    });
  }, [customChapters, customDifficulty, customCategory]);

  const wrongQuestionsPool = useMemo(() => {
    const wrongSet = new Set(progress.wrongQuestionIds);
    return ALL_QUESTIONS.filter((q) => wrongSet.has(q.id));
  }, [progress.wrongQuestionIds]);

  const wrongByChapter = useMemo(() => {
    const counts: Partial<Record<ChapterId, number>> = {};
    for (const q of wrongQuestionsPool) {
      counts[q.chapterId] = (counts[q.chapterId] || 0) + 1;
    }
    return counts;
  }, [wrongQuestionsPool]);

  const showToast = useCallback((msg: string) => {
    setExportFeedback(msg);
    window.setTimeout(() => setExportFeedback(null), 4200);
  }, []);

  const exportPdfOrPrint = useCallback(
    async (defaultFileName: string) => {
      playClick(soundEnabled);
      try {
        if (window.fizyaDesktop?.exportPdf) {
          const res = await window.fizyaDesktop.exportPdf(defaultFileName);
          if (res?.ok) {
            showToast(`فایلی PDF بە سەرکەوتوویی پاشەکەوت کرا (${defaultFileName})`);
          }
          return;
        }
      } catch {
        // Fallback to window.print
      }
      window.print();
    },
    [soundEnabled, showToast]
  );

  const submitExam = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    const currentQs = examQsRef.current;
    const currentAns = answersRef.current;
    const title = modeTitleRef.current;

    let correct = 0;
    const wrongIds: string[] = [];
    const chScores: Record<number, { correct: number; total: number }> = {};

    currentQs.forEach((q) => {
      if (!chScores[q.chapterId]) chScores[q.chapterId] = { correct: 0, total: 0 };
      chScores[q.chapterId].total++;
      if (currentAns[q.id] === q.correctIndex) {
        correct++;
        chScores[q.chapterId].correct++;
      } else {
        wrongIds.push(q.id);
      }
    });

    const pct = Math.round((correct / Math.max(1, currentQs.length)) * 100);
    const result: ExamHistoryItem = {
      id: String(Date.now()),
      date: Date.now(),
      mode: title,
      score: correct * 2,
      total: currentQs.length * 2,
      percentage: pct,
      chapterScores: chScores,
    };

    if (pct >= 80) {
      playLevelUp(soundEnabled);
    } else if (pct >= 50) {
      playCorrect(soundEnabled);
    } else {
      playWrong(soundEnabled);
    }

    setLastResult(result);
    setReviewOnlyWrong(false);
    onFinishExam(result, wrongIds);
    setPhase('review');
  }, [onFinishExam, soundEnabled]);

  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          window.setTimeout(() => submitExam(), 0);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, submitExam]);

  const launchExam = (qs: QuizQuestion[], title: string, mins: number) => {
    if (qs.length === 0) return;
    playClick(soundEnabled);
    submittedRef.current = false;
    examQsRef.current = qs;
    answersRef.current = {};
    modeTitleRef.current = title;

    setExamQs(qs);
    setModeTitle(title);
    setCurIdx(0);
    setAnswers({});
    setFlagged([]);
    setSecondsLeft(Math.max(1, mins) * 60);
    setPhase('running');
  };

  const startFullWizari50 = () => {
    const qs = buildWeightedWizari50(ALL_QUESTIONS);
    launchExam(qs, 'تاقیکردنەوەی تەواوی وزاری (٥٠ پرسیار — ١٠٠ نمرە)', 210);
  };

  const startPredicted2026 = () => {
    const qs = [...PREDICTED_2026_2027];
    launchExam(
      qs,
      `تاقیکردنەوەی پێشبینیکراوی ٢٠٢٦–٢٠٢٧ (${qs.length} پرسیار — ${qs.length * 2} نمرە)`,
      210
    );
  };

  const startCustomExam = () => {
    if (customMatchingPool.length === 0) return;
    const count = Math.min(customCount, customMatchingPool.length);
    const qs = shuffleArray(customMatchingPool).slice(0, count);
    const chLabel =
      customChapters.length === 7
        ? 'بەشی ١–٧'
        : `بەشی ${[...customChapters].sort((a, b) => a - b).join('، ')}`;
    launchExam(
      qs,
      `تاقیکردنەوەی تایبەت (${count} پرسیار • ${chLabel})`,
      customMinutes
    );
  };

  const startAntiMistakeExam = () => {
    if (wrongQuestionsPool.length === 0) return;
    const qs = shuffleArray(wrongQuestionsPool);
    const mins = Math.max(10, Math.min(180, qs.length * 3));
    launchExam(
      qs,
      `تاقیکردنەوەی دژە-هەڵە (${qs.length} پرسیارە هەڵەکەی پێشووت)`,
      mins
    );
  };

  const toggleCustomChapter = (chId: ChapterId) => {
    playClick(soundEnabled);
    setCustomChapters((prev) =>
      prev.includes(chId) ? prev.filter((id) => id !== chId) : [...prev, chId]
    );
  };

  const hh = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mm = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  // ================= PRINT BLANK 2026–2027 PREDICTED EXAM SHEET =================
  if (phase === 'print-blank') {
    const totalPredicted = PREDICTED_2026_2027.length;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Action Bar (hidden when printing / exporting PDF) */}
        <div
          className="card no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            padding: '14px 18px',
            borderColor: 'rgba(56, 189, 248, 0.45)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                playClick(soundEnabled);
                setPhase('setup');
              }}
            >
              <ArrowRight size={16} /> گەڕانەوە بۆ تاقیکردنەوەکان
            </button>
            <strong style={{ fontSize: 15 }}>
              پێشبینینی پەڕەی چاپی پێشبینیکراوی ٢٠٢٦–٢٠٢٧ ({totalPredicted} پرسیار)
            </strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                cursor: 'pointer',
                padding: '6px 10px',
                borderRadius: 10,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
              }}
            >
              <input
                type="checkbox"
                checked={includeAnswerKeyOnBlank}
                onChange={(e) => {
                  playClick(soundEnabled);
                  setIncludeAnswerKeyOnBlank(e.target.checked);
                }}
              />
              کلیلی وەڵام لە کۆتاییدا هەبێت
            </label>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => exportPdfOrPrint('fizya12-predicted-2026-2027-exam.pdf')}
            >
              <FileDown size={16} /> پاشەکەوتکردن بە PDF (A4)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                playClick(soundEnabled);
                window.print();
              }}
            >
              <Printer size={16} /> چاپکردن
            </button>
          </div>
        </div>

        {exportFeedback && (
          <div className="callout callout-emerald no-print" style={{ margin: 0 }}>
            {exportFeedback}
          </div>
        )}

        {/* Official-Style Printable Exam Header */}
        <div className="card" style={{ border: '2px solid var(--border-strong)', padding: 20 }}>
          <div
            style={{
              textAlign: 'center',
              paddingBottom: 14,
              marginBottom: 14,
              borderBottom: '2px solid var(--border)',
            }}
          >
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 700 }}>
              پۆلی ١٢ی زانستی • پڕۆگرامی فەرمی (بەشەکانی ١ تا ٧ — بەشەکانی ٨، ٩، ١٠ تەرک کراون)
            </div>
            <h1 style={{ fontSize: 22, marginTop: 4 }}>
              تاقیکردنەوەی ئەزموونی پێشبینیکراوی فیزیا بۆ ساڵی خوێندنی ٢٠٢٦–٢٠٢٧
            </h1>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-around',
                flexWrap: 'wrap',
                gap: 12,
                marginTop: 12,
                fontSize: 13.5,
                fontWeight: 700,
              }}
            >
              <span>ژمارەی پرسیار: {totalPredicted} پرسیار</span>
              <span>کۆی نمرە: {totalPredicted * 2} نمرە (هەر پرسیارێک ٢ نمرە)</span>
              <span>کات: ٣ کاتژمێر و ٣٠ خولەک</span>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 12,
              fontSize: 13.5,
            }}
          >
            <div>ناوی قوتابی: __________________________</div>
            <div>قوتابخانە / پۆل: ______________________</div>
            <div>نمرە: ________ / {totalPredicted * 2}</div>
          </div>
        </div>

        {/* All Blank Predicted Questions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {PREDICTED_2026_2027.map((q, idx) => (
            <div
              key={q.id}
              className="card"
              style={{ padding: '14px 18px', breakInside: 'avoid', pageBreakInside: 'avoid' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                }}
              >
                <strong style={{ fontSize: 14.5, color: 'var(--text-primary)' }}>
                  پرسیاری ({idx + 1})
                </strong>
                <span>
                  بەشی {q.chapterId} • کەرتی {q.sectionId} • (٢ نمرە)
                </span>
              </div>

              {q.diagramId && (
                <div
                  className="diagram-canvas-wrap"
                  style={{ maxWidth: 420, margin: '6px auto 12px' }}
                >
                  <DiagramArt id={q.diagramId} />
                </div>
              )}

              <p style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 10, lineHeight: 1.8 }}>
                <MathText text={q.question} />
              </p>

              <div className="grid-2" style={{ gap: 8 }}>
                {q.options.map((opt, oIdx) => (
                  <div
                    key={oIdx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '7px 10px',
                      borderRadius: 9,
                      border: '1px solid var(--border)',
                      fontSize: 13.5,
                    }}
                  >
                    <strong style={{ minWidth: 22 }}>({LETTERS[oIdx]})</strong>
                    <MathText text={opt} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Optional Answer Key Table at End */}
        {includeAnswerKeyOnBlank && (
          <div className="card" style={{ breakBefore: 'page', pageBreakBefore: 'always' }}>
            <h2 style={{ fontSize: 17, marginBottom: 12 }}>
              کلیلی وەڵامە ڕاستەکانی پەڕەی پێشبینی ٢٠٢٦–٢٠٢٧
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                gap: 8,
                fontSize: 13,
              }}
            >
              {PREDICTED_2026_2027.map((q, idx) => (
                <div
                  key={q.id}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 700,
                  }}
                >
                  <span>پ {idx + 1}</span>
                  <span style={{ color: 'var(--accent-emerald)' }}>{LETTERS[q.correctIndex]}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================= SETUP PHASE (4 POWERFUL MODES) =================
  if (phase === 'setup') {
    const predictedCount = PREDICTED_2026_2027.length;
    const totalBankCount = ALL_QUESTIONS.length;
    const effectiveCustomCount = Math.min(customCount, customMatchingPool.length);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Executive Setup Header */}
        <div
          className="card"
          style={{
            padding: '20px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div>
            <h1 style={{ fontSize: 22 }}>تاقیکردنەوەی ئەزموونی وزاری (ئۆفلاین)</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 4 }}>
              هەڵسەنگاندنی تەواو لە بانکی {totalBankCount} پرسیاری شیکارکراودا (بەشەکانی ١ تا ٧) — بە کاتژمێر، پەڕەی سۆما و ڕاپۆرتی A4 PDF.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                padding: '6px 12px',
                borderRadius: 10,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              بانکی ئامادە: <strong style={{ color: 'var(--text-primary)' }}>{totalBankCount}</strong> پرسیار
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                playClick(soundEnabled);
                setPhase('print-blank');
              }}
            >
              <FileText size={16} /> پەڕەی بەتاڵی ٢٠٢٦–٢٠٢٧ (PDF / چاپ)
            </button>
          </div>
        </div>

        {/* Top 2 Flagship Full Exam Modes */}
        <div className="grid-2" style={{ gap: 20 }}>
          {/* Mode 1: Full Weighted Wizari 50 */}
          <div
            className="card"
            style={{
              padding: '22px 24px',
              borderTop: '3px solid var(--accent-gold)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <span style={{ color: 'var(--accent-gold)' }}>شێوازی ١ • تاقیکردنەوەی فەرمی</span>
                <span style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                  ٣:٣٠ کاتژمێر • ١٠٠ نمرە
                </span>
              </div>
              <h2 style={{ fontSize: 18, marginBottom: 8 }}>
                تاقیکردنەوەی تەواوی وزاری (٥٠ پرسیار — ١٠٠ نمرە)
              </h2>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                دابەشکردنی قورسایی فەرمی بەسەر بەشەکانی ١ تا ٧دا: ٧ پرسیار لە هەر یەک لە بەشەکانی ١–٥، ١١ پرسیار لە بەشی ٦، و ٤ پرسیار لە بەشی ٧.
              </p>
            </div>
            <button type="button" className="btn btn-primary" onClick={startFullWizari50}>
              <Play size={16} /> دەستپێکردنی تاقیکردنەوەی ٥٠ پرسیاری وزاری
            </button>
          </div>

          {/* Mode 2: Full 2026-2027 Predicted 50 */}
          <div
            className="card"
            style={{
              padding: '22px 24px',
              borderTop: '3px solid var(--accent-emerald)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--accent-emerald)' }}>
                  <Sparkles size={13} /> شێوازی ٢ • پێشبینی ٢٠٢٦–٢٠٢٧
                </span>
                <span style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                  {predictedCount} پرسیار • {predictedCount * 2} نمرە
                </span>
              </div>
              <h2 style={{ fontSize: 18, marginBottom: 8 }}>
                تاقیکردنەوەی پێشبینیکراوی ٢٠٢٦–٢٠٢٧ ({predictedCount} پرسیار — {predictedCount * 2} نمرە)
              </h2>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                تەواوی پرسیارە پێشبینیکراوەکانی ئەمساڵ بەپێی ڕێژەی هاتنەوەی وزاری، لەگەڵ توانای چاپکردنی پەڕەی بەتاڵ بە A4 PDF.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button type="button" className="btn btn-emerald" style={{ flex: 1 }} onClick={startPredicted2026}>
                <Play size={16} /> دەستپێکردنی پێشبینی ٢٠٢٦–٢٠٢٧
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  playClick(soundEnabled);
                  setPhase('print-blank');
                }}
              >
                <Printer size={15} /> چاپی پەڕەی بەتاڵ
              </button>
            </div>
          </div>
        </div>

        {/* Mode 3 & Mode 4: Custom Exam Builder + Anti-Mistake Recovery */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.45fr 1fr', gap: 20, alignItems: 'stretch' }}>
          {/* Mode 3: Custom Exam Builder */}
          <div
            className="card"
            style={{
              padding: '22px 24px',
              borderTop: '3px solid var(--accent-2)',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'var(--accent-2)',
                    marginBottom: 6,
                  }}
                >
                  <SlidersHorizontal size={13} /> شێوازی ٣ • دروستکەری تایبەت
                </div>
                <h2 style={{ fontSize: 18 }}>دروستکەری تاقیکردنەوەی تایبەت (Custom Exam Builder)</h2>
              </div>
              <span
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  padding: '5px 11px',
                  borderRadius: 10,
                  background: 'var(--bg-input)',
                  border: `1px solid ${customMatchingPool.length > 0 ? 'rgba(52,211,153,0.4)' : 'rgba(251,113,133,0.4)'}`,
                  color: customMatchingPool.length > 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                بەردەست: {customMatchingPool.length} لە {totalBankCount} پرسیار
              </span>
            </div>

            {/* Chapter Checkboxes 1-7 */}
            <div
              style={{
                padding: '13px 15px',
                borderRadius: 12,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong style={{ fontSize: 13 }}>بەشەکان هەڵبژێرە (بەشی ١ تا ٧):</strong>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '3px 9px', fontSize: 11.5 }}
                    onClick={() => {
                      playClick(soundEnabled);
                      setCustomChapters([...ALL_CHAPTER_IDS]);
                    }}
                  >
                    هەموویان
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '3px 9px', fontSize: 11.5 }}
                    onClick={() => {
                      playClick(soundEnabled);
                      setCustomChapters([]);
                    }}
                  >
                    سڕینەوە
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {CHAPTERS.map((ch) => {
                  const checked = customChapters.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleCustomChapter(ch.id)}
                      className={`btn ${checked ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ padding: '6px 11px', fontSize: 12.5 }}
                    >
                      {checked ? <CheckSquare size={14} /> : <Square size={14} />}
                      {ch.numberLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty & Category Filters */}
            <div className="grid-2" style={{ gap: 12 }}>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
                  ئاستی قورسی:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(
                    [
                      { key: 'all', label: 'هەموو' },
                      { key: 'ئاسان', label: 'ئاسان' },
                      { key: 'مامناوەند', label: 'مامناوەند' },
                      { key: 'سەخت', label: 'سەخت' },
                    ] as { key: DifficultyFilter; label: string }[]
                  ).map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      className={`btn ${customDifficulty === d.key ? 'btn-gold' : 'btn-ghost'}`}
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => {
                        playClick(soundEnabled);
                        setCustomDifficulty(d.key);
                      }}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
                  جۆری پرسیار:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(
                    [
                      { key: 'all', label: 'هەموو' },
                      { key: 'diagram', label: 'وێنەیی' },
                      { key: 'calculation', label: 'بیرکاری' },
                      { key: 'concept', label: 'تێگەیشتن' },
                      { key: 'unit', label: 'یەکەی هاوتا' },
                    ] as { key: CategoryFilter; label: string }[]
                  ).map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      className={`btn ${customCategory === c.key ? 'btn-secondary' : 'btn-ghost'}`}
                      style={{
                        padding: '5px 10px',
                        fontSize: 12,
                        borderColor: customCategory === c.key ? 'var(--accent)' : undefined,
                      }}
                      onClick={() => {
                        playClick(soundEnabled);
                        setCustomCategory(c.key);
                      }}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Question Count Slider (5-50) & Custom Time Limit */}
            <div className="grid-2" style={{ gap: 12 }}>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, marginBottom: 8 }}>
                  <strong>ژمارەی پرسیار (٥–٥٠):</strong>
                  <strong style={{ color: 'var(--accent)' }}>{customCount} پرسیار</strong>
                </div>
                <input
                  type="range"
                  min={5}
                  max={50}
                  step={1}
                  value={customCount}
                  onChange={(e) => setCustomCount(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, marginBottom: 8 }}>
                  <strong>کاتی دیاریکراو:</strong>
                  <strong style={{ color: 'var(--accent-gold)' }}>{customMinutes} خولەک</strong>
                </div>
                <input
                  type="range"
                  min={10}
                  max={210}
                  step={5}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={effectiveCustomCount === 0}
              style={{ opacity: effectiveCustomCount === 0 ? 0.55 : 1 }}
              onClick={startCustomExam}
            >
              <Play size={16} />
              {effectiveCustomCount > 0
                ? `دەستپێکردنی تاقیکردنەوەی تایبەت (${effectiveCustomCount} پرسیار • ${customMinutes} خولەک)`
                : 'هیچ پرسیارێک بەم فلتەرانە نەدۆزرایەوە — فلتەرەکان بگۆڕە'}
            </button>
          </div>

          {/* Mode 4: Anti-Mistake Recovery */}
          <div
            className="card"
            style={{
              padding: '22px 24px',
              borderTop: '3px solid var(--accent-rose)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--accent-rose)' }}>
                  <ShieldAlert size={14} /> شێوازی ٤ • دژە-هەڵە
                </span>
                <span
                  style={{
                    color: wrongQuestionsPool.length > 0 ? 'var(--accent-rose)' : 'var(--accent-emerald)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {wrongQuestionsPool.length} پرسیاری هەڵە
                </span>
              </div>

              <h2 style={{ fontSize: 18 }}>
                تاقیکردنەوەی دژە-هەڵە (Anti-Mistake Recovery)
              </h2>

              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                تاقیکردنەوەیەکی تایبەت تەنها لەو پرسیارانەی پێشتر تێیاندا هەڵەت کردووە، تا هەموو خاڵە لاوازەکانت بکەیتە خاڵی بەهێز.
              </p>

              {wrongQuestionsPool.length > 0 ? (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 600 }}>
                    دابەشبوونی هەڵەکانت بەپێی بەشەکان:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {ALL_CHAPTER_IDS.filter((id) => (wrongByChapter[id] || 0) > 0).map((id) => (
                      <span key={id} className="pill pill-rose" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        بەشی {id}: {wrongByChapter[id]} پرسیار
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="callout callout-emerald" style={{ margin: 0, fontSize: 13.5, lineHeight: 1.75 }}>
                  ئافەرین! ئێستا هیچ پرسیارێکی هەڵەی تۆمارکراوت نییە. کاتێک لە تاقیکردنەوەکاندا هەڵەت کرد خۆکارانە لێرە کۆدەبنەوە.
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-rose"
              disabled={wrongQuestionsPool.length === 0}
              style={{ opacity: wrongQuestionsPool.length === 0 ? 0.5 : 1 }}
              onClick={startAntiMistakeExam}
            >
              <Play size={16} />
              {wrongQuestionsPool.length > 0
                ? `دەستپێکردنی چاککردنەوەی هەڵەکان (${wrongQuestionsPool.length} پرسیار)`
                : 'هیچ هەڵەیەک تۆمار نەکراوە'}
            </button>
          </div>
        </div>

        {/* Previous Exam History Table */}
        {progress.examHistory.length > 0 && (
          <div className="card" style={{ padding: '20px 24px' }}>
            <h3 style={{ fontSize: 16, marginBottom: 12 }}>تۆماری تاقیکردنەوەکانی پێشووت</h3>
            <table className="styled-table">
              <thead>
                <tr>
                  <th>جۆری تاقیکردنەوە</th>
                  <th>نمرە</th>
                  <th>ڕێژە</th>
                </tr>
              </thead>
              <tbody>
                {progress.examHistory.slice(0, 10).map((h) => (
                  <tr key={h.id}>
                    <td>{h.mode}</td>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                      <span dir="ltr">
                        {h.score} / {h.total}
                      </span>
                    </td>
                    <td>
                      <strong
                        dir="ltr"
                        style={{
                          fontVariantNumeric: 'tabular-nums',
                          color:
                            h.percentage >= 80
                              ? 'var(--accent-emerald)'
                              : h.percentage >= 60
                                ? 'var(--accent-gold)'
                                : 'var(--accent-rose)',
                        }}
                      >
                        {h.percentage}%
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // ================= RUNNING PHASE =================
  if (phase === 'running') {
    const q = examQs[curIdx];
    const isFlagged = flagged.includes(q.id);
    const answeredCount = Object.keys(answers).length;
    const isLowTime = secondsLeft <= 300;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Exam Top Bar */}
        <div
          className="card"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            padding: '14px 20px',
          }}
        >
          <div>
            <strong style={{ fontSize: 15 }}>{modeTitle}</strong>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              وەڵامدراوەتەوە: {answeredCount} لە {examQs.length} • نیشانەکراو: {flagged.length}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              dir="ltr"
              className={`pill ${isLowTime ? 'pill-rose' : 'pill-gold'}`}
              style={{ fontSize: 15, padding: '6px 14px', fontFamily: 'monospace' }}
            >
              <Clock size={15} /> {hh}:{mm}:{ss}
            </span>
            <button type="button" className="btn btn-emerald" onClick={submitExam}>
              تەواوکردن و نمرەدانان
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 250px', gap: 16, alignItems: 'start' }}>
          {/* Active Question */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span className="pill pill-blue">
                  پرسیاری {curIdx + 1} لە {examQs.length} (بەشی {q.chapterId})
                </span>
                <span className="pill pill-purple">{q.difficulty}</span>
              </div>
              <button
                type="button"
                className={`btn ${isFlagged ? 'btn-gold' : 'btn-ghost'}`}
                style={{ padding: '5px 10px', fontSize: 12 }}
                onClick={() => {
                  playClick(soundEnabled);
                  setFlagged((f) =>
                    f.includes(q.id) ? f.filter((x) => x !== q.id) : [...f, q.id]
                  );
                }}
              >
                <Flag size={14} /> {isFlagged ? 'نیشانەکراوە بۆ پێداچوونەوە' : 'نیشانەکردن بۆ دواتر'}
              </button>
            </div>

            {q.diagramId && (
              <div className="diagram-canvas-wrap" style={{ maxWidth: 500, margin: '0 auto 14px' }}>
                <DiagramArt id={q.diagramId} />
              </div>
            )}

            <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, lineHeight: 1.8 }}>
              <MathText text={q.question} />
            </p>

            <div className="grid-2">
              {q.options.map((opt, idx) => {
                const selected = answers[q.id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      playClick(soundEnabled);
                      setAnswers((a) => ({ ...a, [q.id]: idx }));
                    }}
                    style={{
                      textAlign: 'right',
                      padding: '13px 15px',
                      borderRadius: 12,
                      background: selected ? 'rgba(56,189,248,0.22)' : 'var(--bg-input)',
                      border: `1.5px solid ${selected ? '#38bdf8' : 'var(--border)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 14.5,
                    }}
                  >
                    <span className="pill pill-blue">{LETTERS[idx]}</span>
                    <MathText text={opt} />
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={curIdx === 0}
                onClick={() => {
                  playClick(soundEnabled);
                  setCurIdx((i) => i - 1);
                }}
              >
                پرسیاری پێشوو
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (curIdx + 1 < examQs.length) {
                    playClick(soundEnabled);
                    setCurIdx((i) => i + 1);
                  } else {
                    submitExam();
                  }
                }}
              >
                {curIdx + 1 < examQs.length ? 'پرسیاری داهاتوو' : 'تەواوکردنی تاقیکردنەوە'}
              </button>
            </div>
          </div>

          {/* OMR Bubble Sheet Navigator */}
          <div className="card" style={{ padding: 14 }}>
            <h4 style={{ fontSize: 14, marginBottom: 10 }}>پەڕەی سۆما (١ - {examQs.length})</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
              {examQs.map((item, i) => {
                const ans = answers[item.id] !== undefined;
                const flg = flagged.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playClick(soundEnabled);
                      setCurIdx(i);
                    }}
                    style={{
                      height: 34,
                      borderRadius: 8,
                      fontSize: 12.5,
                      fontWeight: 800,
                      border: curIdx === i ? '2px solid #fff' : '1px solid var(--border)',
                      background: flg ? '#fbbf24' : ans ? '#0284c7' : 'var(--bg-input)',
                      color: flg || ans ? '#fff' : 'var(--text-secondary)',
                    }}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= REVIEW PHASE (WITH OFFLINE A4 PDF / PRINT EXPORT) =================
  const reviewedList = reviewOnlyWrong
    ? examQs.filter((q) => answers[q.id] !== q.correctIndex)
    : examQs;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {exportFeedback && (
        <div className="callout callout-emerald no-print" style={{ margin: 0 }}>
          {exportFeedback}
        </div>
      )}

      {lastResult && (
        <div
          className="card"
          style={{
            textAlign: 'center',
            padding: 26,
            borderColor: 'rgba(56,189,248,0.45)',
            breakInside: 'avoid',
          }}
        >
          <Award size={44} color="#fbbf24" style={{ marginBottom: 8 }} />
          <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 4 }}>
            {lastResult.mode}
          </div>
          <h1
            style={{
              fontSize: 28,
              color:
                lastResult.percentage >= 80
                  ? '#34d399'
                  : lastResult.percentage >= 60
                    ? '#fbbf24'
                    : '#fb7185',
            }}
          >
            نمرەکەت: {lastResult.score} لە {lastResult.total} ({lastResult.percentage}%)
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
            {lastResult.percentage >= 80
              ? 'ئافەرین! ئەنجامێکی نایابی وزارییە — بەردەوام بە بەرەو ١٠٠!'
              : 'هەموو پرسیارە هەڵەکانت خۆکارانە خرانە ناو تاقیکردنەوەی دژە-هەڵە بۆ پێداچوونەوە!'}
          </p>

          <div className="grid-4" style={{ marginTop: 18, textAlign: 'right' }}>
            {Object.entries(lastResult.chapterScores).map(([ch, sc]) => {
              const p = Math.round((sc.correct / sc.total) * 100);
              return (
                <div key={ch} className="card" style={{ background: 'var(--bg-input)', padding: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>بەشی {ch}</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: p >= 75 ? '#34d399' : '#fb7185' }}>
                    {sc.correct}/{sc.total} ({p}%)
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="no-print"
            style={{
              display: 'flex',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 10,
              marginTop: 20,
            }}
          >
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => exportPdfOrPrint('fizya12-exam-report.pdf')}
            >
              <FileDown size={16} /> دەرهێنانی ڕاپۆرتی نمرە و شیکار بە PDF (A4)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                playClick(soundEnabled);
                window.print();
              }}
            >
              <Printer size={16} /> چاپکردنی ڕاپۆرت
            </button>
            <button
              type="button"
              className={`btn ${reviewOnlyWrong ? 'btn-rose' : 'btn-ghost'}`}
              onClick={() => {
                playClick(soundEnabled);
                setReviewOnlyWrong((v) => !v);
              }}
            >
              {reviewOnlyWrong ? 'نیشاندانی هەموو پرسیارەکان' : 'تەنها پیشاندانی هەڵەکان'}
            </button>
            <button
              type="button"
              className="btn btn-emerald"
              onClick={() => {
                playClick(soundEnabled);
                setPhase('setup');
              }}
            >
              <RotateCcw size={16} /> گەڕانەوە بۆ تاقیکردنەوەی نوێ
            </button>
          </div>
        </div>
      )}

      {/* Full Answer Key & Solution Review */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {reviewedList.map((q) => {
          const origIdx = examQs.findIndex((item) => item.id === q.id);
          const picked = answers[q.id];
          const ok = picked === q.correctIndex;
          return (
            <div
              key={q.id}
              className="card"
              style={{
                borderRight: `4px solid ${ok ? '#34d399' : '#fb7185'}`,
                breakInside: 'avoid',
                pageBreakInside: 'avoid',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
                <strong>
                  پرسیاری {origIdx + 1} (بەشی {q.chapterId} • کەرتی {q.sectionId})
                </strong>
                <span className={`pill ${ok ? 'pill-emerald' : 'pill-rose'}`}>
                  {ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  {ok ? 'ڕاست (+٢ نمرە)' : picked === undefined ? 'وەڵام نەدراوەتەوە' : 'هەڵە'}
                </span>
              </div>

              {q.diagramId && (
                <div className="diagram-canvas-wrap" style={{ maxWidth: 420, margin: '8px auto 10px' }}>
                  <DiagramArt id={q.diagramId} />
                </div>
              )}

              <p style={{ fontSize: 14.5, marginBottom: 8 }}>
                <MathText text={q.question} />
              </p>
              <div style={{ fontSize: 13.5, color: 'var(--accent-emerald)', marginBottom: 6 }}>
                <strong>وەڵامی ڕاست ({LETTERS[q.correctIndex]}): </strong>
                <MathText text={q.options[q.correctIndex]} />
              </div>
              {!ok && picked !== undefined && (
                <div style={{ fontSize: 13, color: 'var(--accent-rose)', marginBottom: 6 }}>
                  <strong>وەڵامی تۆ ({LETTERS[picked]}): </strong>
                  <MathText text={q.options[picked]} />
                </div>
              )}
              <div className="callout" style={{ padding: '8px 12px', fontSize: 13 }}>
                {q.solutionSteps.map((s, i) => (
                  <div key={i}>
                    • <MathText text={s} />
                  </div>
                ))}
              </div>
              {q.trapWarning && (
                <div className="callout callout-gold" style={{ padding: '7px 12px', fontSize: 12.5, marginTop: 8 }}>
                  <strong>ئاگاداربە (تەڵەی وزاری): </strong>
                  <MathText text={q.trapWarning} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
