import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Image as ImageIcon,
  PlayCircle,
  Calculator,
  CalendarDays,
  Layers,
  Sparkles,
  Award,
  Timer,
  Download,
  Upload,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { CHAPTERS } from '../data/chapters';
import { FLASHCARDS } from '../data/flashcards';
import { DIAGRAMS_META } from '../data/diagramsMeta';
import { INFOGRAPHICS } from '../data/infographics';
import { SIMULATIONS } from '../components/simulations/SimulationRegistry';
import { ALL_QUESTIONS } from '../data/questions';
import { ALL_CHECKPOINT_QUESTIONS } from '../data/selfStudyGuides';
import { LearningAdventureMap } from '../components/LearningAdventureMap';
import { playClick, playLevelUp } from '../utils/soundEngine';
import { ChapterId, UserProgress } from '../types';

interface DashboardProps {
  progress: UserProgress;
  onNavigate: (tab: string, chapterId?: ChapterId, sectionId?: string) => void;
  onImportProgress: (data: UserProgress) => void;
  onEarnXp?: (amount: number) => void;
  onAddStudyMinutes?: (mins: number) => void;
}

export const DashboardPage: React.FC<DashboardProps> = ({
  progress,
  onNavigate,
  onImportProgress,
  onEarnXp,
  onAddStudyMinutes,
}) => {
  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoMode, setPomoMode] = useState<'study' | 'break'>('study');
  const [pomoDoneKind, setPomoDoneKind] = useState<'study' | 'break' | null>(null);
  const [backupMsg, setBackupMsg] = useState('');

  useEffect(() => {
    if (!pomoRunning) return;
    const id = setInterval(() => {
      setPomoSec((s) => {
        if (s <= 1) {
          setPomoRunning(false);
          playLevelUp(progress.soundEnabled);
          if (pomoMode === 'study') {
            onEarnXp?.(20);
            onAddStudyMinutes?.(25);
            setPomoDoneKind('study');
          } else {
            setPomoDoneKind('break');
          }
          const nextMode = pomoMode === 'study' ? 'break' : 'study';
          setPomoMode(nextMode);
          return nextMode === 'study' ? 25 * 60 : 5 * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [pomoRunning, pomoMode, progress.soundEnabled, onEarnXp, onAddStudyMinutes]);

  const totalSections = useMemo(
    () => CHAPTERS.reduce((acc, c) => acc + c.sections.length, 0),
    []
  );
  const completedCount = progress.completedSections.length;
  const masteredCards = Object.values(progress.cardStates).filter((s) => s.repetitions >= 2).length;
  const bestExam = progress.examHistory.reduce((mx, e) => Math.max(mx, e.percentage), 0);
  const predictedCount = useMemo(
    () => ALL_QUESTIONS.filter((q) => q.isPredicted2026_2027).length,
    []
  );
  const wizariCount = ALL_QUESTIONS.length - predictedCount;

  // Next uncompleted section across all 22 sections for 1-click guided continuation
  const nextSectionTarget = useMemo(() => {
    for (const ch of CHAPTERS) {
      for (const sec of ch.sections) {
        if (!progress.completedSections.includes(sec.id)) {
          return { chId: ch.id, sectionId: sec.id, title: sec.title, chapterLabel: ch.numberLabel };
        }
      }
    }
    return null;
  }, [progress.completedSections]);

  // Overall Readiness Mastery Percentage (Sections 55% + Mastered Flashcards 25% + Best Exam 20%)
  const readinessPct = useMemo(() => {
    const secRatio = totalSections > 0 ? completedCount / totalSections : 0;
    const cardRatio = FLASHCARDS.length > 0 ? masteredCards / FLASHCARDS.length : 0;
    const examRatio = Math.min(1, bestExam / 100);
    return Math.round((secRatio * 0.55 + cardRatio * 0.25 + examRatio * 0.2) * 100);
  }, [completedCount, totalSections, masteredCards, bestExam]);

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - readinessPct / 100);

  const handleExport = async () => {
    playClick(progress.soundEnabled);
    if (window.fizyaDesktop?.exportProgress) {
      const res = await window.fizyaDesktop.exportProgress(progress);
      if (res.ok) setBackupMsg('پاشەکەوت بە سەرکەوتوویی هەڵگیرا ✓');
    } else {
      const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'fizya12-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      setBackupMsg('فایلی پاشەکەوت داگیرا ✓');
    }
  };

  const handleImport = async () => {
    playClick(progress.soundEnabled);
    if (window.fizyaDesktop?.importProgress) {
      const res = await window.fizyaDesktop.importProgress();
      if (res.ok && res.data) {
        onImportProgress(res.data);
        setBackupMsg('پێشکەوتن بە سەرکەوتوویی گەڕێنرایەوە ✓');
      }
    }
  };

  const mm = String(Math.floor(pomoSec / 60)).padStart(2, '0');
  const ss = String(pomoSec % 60).padStart(2, '0');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Executive 2-Column Editorial Hero */}
      <section className="hero-pro">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              width: 'fit-content',
              padding: '4px 12px',
              borderRadius: 99,
              background: 'var(--accent-soft)',
              border: '1px solid var(--border-strong)',
              color: 'var(--accent)',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <ShieldCheck size={14} />
            <span>خۆفێرکردنی تەواو • ١٠٠٪ ئۆفلاین • ب١–٧</span>
          </div>

          <h1 style={{ fontSize: 27, lineHeight: 1.42 }}>
            پلاتفۆڕمی زیرەکی فیزیای پۆلی ١٢ی زانستی
          </h1>

          <p style={{ color: 'var(--text-secondary)', fontSize: 14.5, maxWidth: 680 }}>
            تەواوی فیزیای پۆلی ١٢ بە شێوازی مامۆستای تایبەت لە سفرەوە تا ١٠٠ — بێ پێویستی بە مامۆستای
            تایبەت، کتێب، یان مەلزەمە. هەموو کەرتێک شەرحی سادە، کلیلە وشە، پرسیارەکانی بۆچی و چۆن،
            وێنەی HD، سیمولەیشنی زیندوو، و پشکنینی تێگەیشتنی تێدایە.
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 4 }}>
            <button
              className="btn btn-primary"
              onClick={() =>
                nextSectionTarget
                  ? onNavigate('chapters', nextSectionTarget.chId, nextSectionTarget.sectionId)
                  : onNavigate('chapters', 1, '1-1')
              }
            >
              <BookOpen size={16} />
              <span>
                {nextSectionTarget
                  ? `بەردەوام بە: ${nextSectionTarget.title}`
                  : 'پێداچوونەوەی گشتی (بەشی ١ تا ٧)'}
              </span>
              <ArrowLeft size={15} />
            </button>

            <button className="btn btn-secondary" onClick={() => onNavigate('foundations')}>
              <Compass size={16} />
              <span>بنەماکانی بیرکاری لە سفرەوە</span>
            </button>

            <button className="btn btn-ghost" onClick={() => onNavigate('exam')}>
              <Award size={16} />
              <span>تاقیکردنەوەی وزاری</span>
            </button>
          </div>
        </div>

        {/* Left Column: SVG Circular Readiness Ring Card */}
        <div className="readiness-ring-card" style={{ minWidth: 238 }}>
          <div style={{ position: 'relative', width: 112, height: 112 }}>
            <svg width={112} height={112} viewBox="0 0 112 112" aria-label="ڕێژەی ئامادەیی وزاری">
              <circle
                cx={56}
                cy={56}
                r={ringRadius}
                fill="none"
                stroke="var(--surface-chip)"
                strokeWidth={9}
              />
              <circle
                cx={56}
                cy={56}
                r={ringRadius}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={9}
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 56 56)"
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span
                dir="ltr"
                style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1 }}
              >
                {readinessPct}%
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
                ئامادەیی وزاری
              </span>
            </div>
          </div>

          <div
            style={{
              width: '100%',
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '6px 10px',
              paddingTop: 8,
              borderTop: '1px solid var(--border)',
              fontSize: 11.5,
              color: 'var(--text-secondary)',
            }}
          >
            <div>
              <strong dir="ltr" style={{ color: 'var(--text-primary)' }}>
                {ALL_QUESTIONS.length}+{ALL_CHECKPOINT_QUESTIONS.length}
              </strong>{' '}
              پرسیار
            </div>
            <div>
              <strong dir="ltr" style={{ color: 'var(--text-primary)' }}>
                {FLASHCARDS.length}
              </strong>{' '}
              فلاش کارت
            </div>
            <div>
              <strong dir="ltr" style={{ color: 'var(--text-primary)' }}>
                {DIAGRAMS_META.length}
              </strong>{' '}
              وێنەی HD
            </div>
            <div>
              <strong dir="ltr" style={{ color: 'var(--text-primary)' }}>
                {SIMULATIONS.length}
              </strong>{' '}
              سیمولەیشن
            </div>
          </div>
        </div>
      </section>

      {/* Dignified Slim Curriculum Scope Strip */}
      <div className="scope-strip">
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'var(--accent-emerald)',
              flexShrink: 0,
            }}
          />
          <strong style={{ color: 'var(--text-primary)' }}>
            تەنها بەشەکانی ١ تا ٧ داخڵن — بەشەکانی ٨، ٩ و ١٠ تەرک کراون
          </strong>
        </div>
        <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
          پڕۆگرامی فەرمی ٢٠٢٦–٢٠٢٧ • <span dir="ltr">{totalSections}</span> کەرتی تەواو
        </span>
      </div>

      {/* 4 Clean KPI Stat Cards */}
      <div className="grid-4">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>
              تەواوکردنی کەرتەکان
            </span>
            <BookOpen size={18} color="var(--accent)" />
          </div>
          <div dir="ltr" style={{ fontSize: 25, fontWeight: 800, margin: '6px 0', textAlign: 'right' }}>
            {completedCount}{' '}
            <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 600 }}>
              / {totalSections}
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${(completedCount / Math.max(1, totalSections)) * 100}%` }}
            />
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>
              فلاش کارتی شارەزابوو
            </span>
            <Layers size={18} color="var(--accent-emerald)" />
          </div>
          <div dir="ltr" style={{ fontSize: 25, fontWeight: 800, margin: '6px 0', textAlign: 'right' }}>
            {masteredCards}{' '}
            <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 600 }}>
              / {FLASHCARDS.length}
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${(masteredCards / Math.max(1, FLASHCARDS.length)) * 100}%` }}
            />
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>
              بانکی پرسیارەکان
            </span>
            <HelpCircle size={18} color="var(--accent-2)" />
          </div>
          <div style={{ fontSize: 25, fontWeight: 800, margin: '6px 0', display: 'flex', alignItems: 'baseline', gap: 7 }}>
            <span dir="ltr">{ALL_QUESTIONS.length}</span>
            <span dir="ltr" style={{ fontSize: 12.5, color: 'var(--accent-emerald)', fontWeight: 700 }}>
              (+{ALL_CHECKPOINT_QUESTIONS.length} پشکنین)
            </span>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            <span dir="ltr">{wizariCount}</span> وزاری + <span dir="ltr">{predictedCount}</span> پێشبینی ٢٠٢٦–٢٠٢٧
          </span>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600 }}>
              بەرزترین نمرەی ئەزموونی
            </span>
            <Award size={18} color="var(--accent-gold)" />
          </div>
          <div
            dir="ltr"
            style={{ fontSize: 25, fontWeight: 800, margin: '6px 0', color: 'var(--accent-gold)', textAlign: 'right' }}
          >
            {bestExam}%
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            تاقیکردنەوەکان: <span dir="ltr">{progress.examHistory.length}</span> • خێرایی:{' '}
            <span dir="ltr">{progress.blitzHighScore || 0}</span>
          </span>
        </div>
      </div>

      {/* Interactive Chapters 1-7 Self-Study Roadmap */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div>
            <h2 style={{ fontSize: 19 }}>نەخشەی خوێندنی بەشەکانی ١ تا ٧</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              هەر بەشێک هەڵبژێرە بۆ دەستپێکردنی وانەی ٤ قۆناغی مامۆستای زیرەک
            </p>
          </div>
          <button className="btn btn-ghost" onClick={() => onNavigate('planner')}>
            <CalendarDays size={15} /> پلاندانەری ڕۆژانە
          </button>
        </div>

        <div className="chapter-roadmap-grid">
          {CHAPTERS.map((ch) => {
            const done = ch.sections.filter((s) => progress.completedSections.includes(s.id)).length;
            const pct = Math.round((done / ch.sections.length) * 100);
            const firstOpenSection =
              ch.sections.find((s) => !progress.completedSections.includes(s.id)) || ch.sections[0];
            return (
              <div
                key={ch.id}
                className="card card-interactive"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  borderTop: `3px solid ${ch.color}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12.5, fontWeight: 800, color: ch.color }}>
                    {ch.numberLabel}
                  </span>
                  <span className="pill" style={{ fontSize: 11.5 }}>
                    <span dir="ltr">{ch.wizariWeightPercent}%</span> وزاری
                  </span>
                </div>

                <h3 style={{ fontSize: 15.5 }}>{ch.title}</h3>
                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', flex: 1 }}>
                  {ch.subtitle}
                </p>

                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--text-muted)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>{ch.wizariAvgQuestions}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <CheckCircle2 size={13} color={ch.color} />
                    <span dir="ltr">
                      {done}/{ch.sections.length}
                    </span>{' '}
                    کەرت
                  </span>
                </div>

                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%`, background: ch.color }} />
                </div>

                <button
                  className="btn btn-secondary"
                  style={{ width: '100%', marginTop: 2, padding: '7px 12px', fontSize: 13 }}
                  onClick={() => onNavigate('chapters', ch.id, firstOpenSection.id)}
                >
                  <span>{done === ch.sections.length ? 'پێداچوونەوەی بەش' : 'خوێندنی بەش'}</span>
                  <ArrowLeft size={14} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Learning Adventure Map + Rank & Achievement Badges */}
      <LearningAdventureMap
        progress={progress}
        onOpenChapter={(chId: ChapterId) => onNavigate('chapters', chId)}
      />

      {/* Clean Studio Quick-Access Grid (8 Balanced Cards) */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <h2 style={{ fontSize: 19 }}>ستۆدیۆ و تاقیگەکانی خوێندن</h2>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>چوونەژوورەوەی خێرا</span>
        </div>

        <div className="grid-4">
          <button
            className="card card-interactive"
            style={{ textAlign: 'right' }}
            onClick={() => onNavigate('foundations')}
          >
            <Compass size={22} color="var(--accent)" style={{ marginBottom: 9 }} />
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>بنەماکانی بیرکاری و یەکەکان</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              گۆڕەری زیندووی یەکە، پێشگرەکانی SI، گۆشەکان، و ٣ یاسای دەستی ڕاست
            </p>
          </button>

          <button
            className="card card-interactive"
            style={{ textAlign: 'right' }}
            onClick={() => onNavigate('diagrams')}
          >
            <ImageIcon size={22} color="var(--accent)" style={{ marginBottom: 9 }} />
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>وێنە HDەکانی کتێب</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              <span dir="ltr">{DIAGRAMS_META.length}</span> وێنەی سەرلەنوێ کێشراوە بە زووم، نووسین و بەراورد
            </p>
          </button>

          <button
            className="card card-interactive"
            style={{ textAlign: 'right' }}
            onClick={() => onNavigate('motion')}
          >
            <PlayCircle size={22} color="var(--accent-2)" style={{ marginBottom: 9 }} />
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>مۆشنگرافی و ئینفۆگرافیک</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              <span dir="ltr">{SIMULATIONS.length}</span> سیمولەیشنی زیندووی 60fps +{' '}
              <span dir="ltr">{INFOGRAPHICS.length}</span> نەخشەی هزری
            </p>
          </button>

          <button
            className="card card-interactive"
            style={{ textAlign: 'right' }}
            onClick={() => onNavigate('solver')}
          >
            <Calculator size={22} color="var(--accent)" style={{ marginBottom: 9 }} />
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>شیکارکەری یاساکان</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              <span dir="ltr">18</span> یاسای سەرەکی بەشی ١–٧ بە شیکاری هەنگاو بە هەنگاو
            </p>
          </button>

          <button
            className="card card-interactive"
            style={{ textAlign: 'right' }}
            onClick={() => onNavigate('flashcards')}
          >
            <Layers size={22} color="var(--accent-emerald)" style={{ marginBottom: 9 }} />
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>فلاش کارت و خێرایی ٦٠ چرکە</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              <span dir="ltr">{FLASHCARDS.length}</span> کارتی SM-2 + یاری خێرایی بۆ چەسپاندنی بیرەوەری
            </p>
          </button>

          <button
            className="card card-interactive"
            style={{ textAlign: 'right' }}
            onClick={() => onNavigate('predictions')}
          >
            <Sparkles size={22} color="var(--accent-gold)" style={{ marginBottom: 9 }} />
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>وزاری و پێشبینی ٢٠٢٦–٢٠٢٧</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              <span dir="ltr">{wizariCount}</span> وزاری + <span dir="ltr">{predictedCount}</span> پێشبینی بە شیکاری تەواو
            </p>
          </button>

          <button
            className="card card-interactive"
            style={{ textAlign: 'right' }}
            onClick={() => onNavigate('exam')}
          >
            <Award size={22} color="var(--accent-rose)" style={{ marginBottom: 9 }} />
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>تاقیکردنەوەی وزاری</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              تاقیکردنەوەی ٥٠ پرسیاری تەواو، پێشبینی، دروستکەری تایبەت و PDF
            </p>
          </button>

          <button
            className="card card-interactive"
            style={{ textAlign: 'right' }}
            onClick={() => onNavigate('planner')}
          >
            <CalendarDays size={22} color="var(--accent-orange)" style={{ marginBottom: 9 }} />
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>پلاندانەری وزاری</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              ژمێرەری پێچەوانەی وزاری و دابەشکردنی زیرەکی هەموو <span dir="ltr">{totalSections}</span> کەرتەکە
            </p>
          </button>
        </div>
      </div>

      {/* Bottom Row: Pomodoro Smart Study Timer + Offline Backup */}
      <div className="grid-2">
        <div
          className="card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <Timer size={18} color="var(--accent)" />
              <h3 style={{ fontSize: 15 }}>تەکنیکی پۆمۆدۆرۆ (تەرکیزی زیرەک)</h3>
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {pomoDoneKind === 'study' ? (
                <>
                  ئافەرین! ٢٥ خولەک تەرکیز تەواو بوو <span dir="ltr">(+20 XP)</span>
                </>
              ) : pomoDoneKind === 'break' ? (
                'کاتی پشوو تەواو بوو — ئامادەیت بۆ دەورێکی نوێ!'
              ) : pomoMode === 'study' ? (
                <>
                  ٢٥ خولەک خوێندنی قووڵ بێ مۆبایل <span dir="ltr">(+20 XP)</span>
                </>
              ) : (
                '٥ خولەک پشووی مێشک'
              )}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              dir="ltr"
              style={{
                fontSize: 26,
                fontWeight: 800,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                color: 'var(--accent)',
              }}
            >
              {mm}:{ss}
            </span>
            <button
              className="btn btn-primary"
              onClick={() => {
                playClick(progress.soundEnabled);
                setPomoDoneKind(null);
                setPomoRunning((r) => !r);
              }}
            >
              {pomoRunning ? 'وەستان' : 'دەستپێکردن'}
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                playClick(progress.soundEnabled);
                setPomoRunning(false);
                setPomoMode('study');
                setPomoSec(25 * 60);
                setPomoDoneKind(null);
              }}
            >
              ڕێکخستنەوە
            </button>
          </div>
        </div>

        <div
          className="card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h3 style={{ fontSize: 15, marginBottom: 4 }}>پاشەکەوتی پێشکەوتن (ئۆفلاین)</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {backupMsg || 'هەموو پێشکەوتن و تێبینییەکانت خۆکارانە لەسەر کۆمپیوتەرەکەت هەڵدەگیرێن.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={handleExport}>
              <Download size={15} /> هەڵگرتن (Backup)
            </button>
            {window.fizyaDesktop?.importProgress && (
              <button className="btn btn-ghost" onClick={handleImport}>
                <Upload size={15} /> گەڕاندنەوە
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
