import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  Circle,
  Printer,
  Sparkles,
  Flame,
  BookOpen,
  Target,
  Image as ImageIcon,
  Award,
  ArrowUpLeft,
  RotateCcw,
  AlertTriangle,
  TrendingUp,
  Layers,
} from 'lucide-react';
import { CHAPTERS, OMITTED_CHAPTERS_NOTE } from '../data/chapters';
import { ChapterId, UserProgress } from '../types';
import { playClick, playCorrect, playLevelUp } from '../utils/soundEngine';

export interface StudyPlannerPageProps {
  progress: UserProgress;
  onUpdatePlanner: (patch: Partial<UserProgress>) => void;
  onOpenChapter: (chId: ChapterId) => void;
}

type TaskKind = 'section' | 'ch6-boost' | 'revision' | 'diagram' | 'mock-exam';

interface StudyTask {
  id: string;
  kind: TaskKind;
  title: string;
  subtitle: string;
  hours: number;
  chapterId?: ChapterId;
  sectionId?: string;
  badgeText?: string;
}

interface StudyDay {
  dayNumber: number;
  dayKey: string;
  dateLabel: string;
  phase: 'study' | 'ch6-focus' | 'review' | 'exam';
  phaseLabel: string;
  totalHours: number;
  tasks: StudyTask[];
}

const KURDISH_MONTHS = [
  'کانوونی دووەم',
  'شوبات',
  'ئازار',
  'نیسان',
  'ئایار',
  'حوزەیران',
  'تەممووز',
  'ئاب',
  'ئەیلوول',
  'تشرینی یەکەم',
  'تشرینی دووەم',
  'کانوونی یەکەم',
];

function formatKurdishDate(date: Date): string {
  const day = date.getDate();
  const month = KURDISH_MONTHS[date.getMonth()] ?? '';
  const year = date.getFullYear();
  return `${day}ی ${month} ${year}`;
}

function parseIsoDateLocal(iso: string): Date | null {
  const parts = iso.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [year, month, day] = parts;
  if (year < 2020 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return new Date(year, month - 1, day);
}

function toIsoDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildSmartRoadmap(dailyHours: number): StudyDay[] {
  const tasks: StudyTask[] = [];

  for (const ch of CHAPTERS) {
    for (const sec of ch.sections) {
      const isCh6 = ch.id === 6;
      tasks.push({
        id: `sec-${sec.id}`,
        kind: 'section',
        title: sec.title,
        subtitle: `${ch.numberLabel}: ${ch.title} (${sec.pages})`,
        hours: isCh6 ? 2 : 1.25,
        chapterId: ch.id,
        sectionId: sec.id,
        badgeText: isCh6 ? '٢٣٪ وزاری — پێشینەی یەکەم' : `${ch.wizariWeightPercent}% وزاری`,
      });
    }

    if (ch.id === 2) {
      tasks.push({
        id: 'rev-ch1-2',
        kind: 'revision',
        title: 'پێداچوونەوە و وێنەکانی میکانیکی خولانەوە (بەشی ١ و ٢)',
        subtitle: 'پێداچوونەوەی خاڵی جێگیر، زەبر، هاوسەنگی و پێشبڕکێی خلۆربوونەوە + فلاش کارت',
        hours: 1.5,
        chapterId: 2,
        badgeText: 'پێداچوونەوە',
      });
    }

    if (ch.id === 4) {
      tasks.push({
        id: 'rev-ch3-4',
        kind: 'revision',
        title: 'پێداچوونەوە و وێنەکانی شەپۆل و دەنگ (بەشی ٣ و ٤)',
        subtitle: 'جووڵەی هارمۆنی، شەپۆلی وەستاو، دۆپلەر، دێسیبێل و بۆڕییە کراوە و داخراوەکان',
        hours: 1.5,
        chapterId: 4,
        badgeText: 'پێداچوونەوە',
      });
    }

    if (ch.id === 6) {
      tasks.push({
        id: 'boost-ch6-induction',
        kind: 'ch6-boost',
        title: 'وۆرکشۆپی قووڵی بەشی ٦ (بەشی یەکەم): فەرادای، لێنز و خودموگنەکاری',
        subtitle: 'تەرخانکردنی کاتی زیادە بۆ گرنگترین بەشی وزاری (٢٣٪) — یاسای دەستی ڕاست، لێنز و هێنری',
        hours: 2,
        chapterId: 6,
        badgeText: 'کاتی زیادەی بەشی ٦',
      });
      tasks.push({
        id: 'boost-ch6-ac-rlc',
        kind: 'ch6-boost',
        title: 'وۆرکشۆپی قووڵی بەشی ٦ (بەشی دووەم): تەزووی گۆڕاو، RLC و ترانسفۆرمەر',
        subtitle: 'ڕاهێنانی ڕەوگەییەکان، زرنگانەوەی RLC، بەهای کاریگەر و هاوکێشەی ترانسفۆرمەر',
        hours: 2,
        chapterId: 6,
        badgeText: 'کاتی زیادەی بەشی ٦',
      });
    }
  }

  // Final High-Yield Wizari Sprint
  tasks.push(
    {
      id: 'sprint-diagrams',
      kind: 'diagram',
      title: 'ڕۆژی تایبەتی ٢٨ وێنە HD و خاڵە کارلێکییەکان (بەشی ١ تا ٧)',
      subtitle: 'شاردنەوەی ناوەکان لە هەموو وێنە گرنگەکانی کتێب و شیکارکردنی کویزە وێنەییەکان',
      hours: 2,
      chapterId: 5,
      badgeText: 'وێنە HD',
    },
    {
      id: 'sprint-units-formulas',
      kind: 'revision',
      title: 'ڕۆژی یەکە هاوتاکان، یاسا زێڕینەکان و تەڵە وزارییەکان',
      subtitle: 'پێداچوونەوەی خێرای تێسلا، وێبەر، هێنری، ئۆم و چالێنجی ٦٠ چرکەیی (Speed Blitz)',
      hours: 1.75,
      chapterId: 6,
      badgeText: 'یاسا و یەکەکان',
    },
    {
      id: 'sprint-mock-predicted',
      kind: 'mock-exam',
      title: 'تاقیکردنەوەی ئەزموونی پێشبینیکراوی ٢٠٢٦–٢٠٢٧ (٥٠ پرسیار — ١٠٠ نمرە)',
      subtitle: 'تەواوی ٥٠ پرسیارە پێشبینیکراوەکە لە ماوەی ٣:٣٠ کاتژمێردا بەپێی دابەشبوونی فەرمی بەشەکانی ١ تا ٧',
      hours: 3.5,
      badgeText: 'پێشبینی ٢٠٢٦–٢٠٢٧',
    },
    {
      id: 'sprint-final-recovery',
      kind: 'mock-exam',
      title: 'شیکارکردنی هەڵەکان و تاقیکردنەوەی تەواوی وزاری کۆتایی',
      subtitle: 'گەڕانەوە بۆ پرسیارە هەڵەکان (دژە-هەڵە) و دڵنیابوونەوە لە ئامادەیی ١٠٠٪ پێش ڕۆژی تاقیکردنەوە',
      hours: 2.5,
      badgeText: 'ئامادەیی ١٠٠٪',
    }
  );

  // Pack tasks into days cleanly respecting dailyHours
  const days: StudyDay[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let currentTasks: StudyTask[] = [];
  let currentHours = 0;

  const flushDay = () => {
    if (currentTasks.length === 0) return;
    const dayNumber = days.length + 1;
    const dateObj = new Date(today.getTime() + (dayNumber - 1) * 86400000);

    const hasExam = currentTasks.some((t) => t.kind === 'mock-exam');
    const hasDiagramOrRev = currentTasks.every(
      (t) => t.kind === 'revision' || t.kind === 'diagram'
    );
    const hasCh6Focus = currentTasks.some(
      (t) => t.kind === 'ch6-boost' || t.chapterId === 6
    );

    let phase: StudyDay['phase'] = 'study';
    let phaseLabel = 'خوێندنی کەرتەکان';
    if (hasExam) {
      phase = 'exam';
      phaseLabel = 'تاقیکردنەوەی ئەزموونی';
    } else if (hasDiagramOrRev) {
      phase = 'review';
      phaseLabel = 'پێداچوونەوە و وێنە';
    } else if (hasCh6Focus) {
      phase = 'ch6-focus';
      phaseLabel = 'تەرکیزی بەشی ٦ (٢٣٪)';
    }

    days.push({
      dayNumber,
      dayKey: `day-${dayNumber}`,
      dateLabel: formatKurdishDate(dateObj),
      phase,
      phaseLabel,
      totalHours: Number(currentHours.toFixed(2)),
      tasks: currentTasks,
    });
    currentTasks = [];
    currentHours = 0;
  };

  for (const task of tasks) {
    if (task.kind === 'mock-exam') {
      flushDay();
      currentTasks = [task];
      currentHours = task.hours;
      flushDay();
      continue;
    }

    const canFit =
      currentTasks.length === 0 || currentHours + task.hours <= dailyHours + 0.25;

    if (!canFit) {
      flushDay();
    }
    currentTasks.push(task);
    currentHours += task.hours;
  }
  flushDay();

  return days;
}

export const StudyPlannerPage: React.FC<StudyPlannerPageProps> = ({
  progress,
  onUpdatePlanner,
  onOpenChapter,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'remaining' | 'ch6' | 'exam'>('all');
  const [exportStatus, setExportStatus] = useState('');

  const soundEnabled = progress.soundEnabled ?? true;
  const examDateStr = progress.examTargetDate || '2027-06-01';
  const dailyHours = Math.min(6, Math.max(1, Math.round(progress.plannerDailyHours || 2)));
  const checkedDays = progress.plannerCheckedDays ?? [];

  const daysRemaining = useMemo(() => {
    const target = parseIsoDateLocal(examDateStr);
    if (!target) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.ceil((target.getTime() - today.getTime()) / 86400000);
    return Math.max(0, diff);
  }, [examDateStr]);

  const roadmap = useMemo(() => buildSmartRoadmap(dailyHours), [dailyHours]);

  const totalSections = useMemo(
    () => CHAPTERS.reduce((sum, ch) => sum + ch.sections.length, 0),
    []
  );

  const validCheckedCount = useMemo(
    () => roadmap.filter((d) => checkedDays.includes(d.dayKey)).length,
    [roadmap, checkedDays]
  );

  const planPercent =
    roadmap.length > 0 ? Math.round((validCheckedCount / roadmap.length) * 100) : 0;

  const filteredDays = useMemo(() => {
    return roadmap.filter((d) => {
      if (filterMode === 'remaining') return !checkedDays.includes(d.dayKey);
      if (filterMode === 'ch6') {
        return d.phase === 'ch6-focus' || d.tasks.some((t) => t.chapterId === 6);
      }
      if (filterMode === 'exam') {
        return d.phase === 'exam' || d.phase === 'review';
      }
      return true;
    });
  }, [roadmap, filterMode, checkedDays]);

  const handleToggleDay = (dayKey: string) => {
    const alreadyChecked = checkedDays.includes(dayKey);
    const next = alreadyChecked
      ? checkedDays.filter((k) => k !== dayKey)
      : [...checkedDays, dayKey];

    onUpdatePlanner({ plannerCheckedDays: next });

    if (alreadyChecked) {
      playClick(soundEnabled);
    } else {
      const nextDoneCount = roadmap.filter((d) => next.includes(d.dayKey)).length;
      if (nextDoneCount === roadmap.length && roadmap.length > 0) {
        playLevelUp(soundEnabled);
      } else {
        playCorrect(soundEnabled);
      }
    }
  };

  const handleSetQuickDays = (offsetDays: number) => {
    playClick(soundEnabled);
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    onUpdatePlanner({ examTargetDate: toIsoDateLocal(d) });
  };

  const handleExportPdf = async () => {
    playClick(soundEnabled);
    try {
      if (window.fizyaDesktop?.exportPdf) {
        const res = await window.fizyaDesktop.exportPdf('fizya12-study-plan.pdf');
        if (res?.ok) {
          setExportStatus('پلانی خوێندن بە شێوەی PDF پاشەکەوت کرا ✓');
          playCorrect(soundEnabled);
          setTimeout(() => setExportStatus(''), 4500);
          return;
        }
      }
      window.print();
    } catch {
      window.print();
    }
  };

  const totalPlanHours = useMemo(
    () => Math.round(roadmap.reduce((s, d) => s + d.totalHours, 0)),
    [roadmap]
  );

  const isComfortablePace = daysRemaining >= roadmap.length;
  const weeksRemaining = Math.floor(daysRemaining / 7);
  const extraDays = daysRemaining % 7;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Live Wizari Exam Countdown Banner */}
      <div
        className="card"
        style={{
          background:
            'linear-gradient(135deg, rgba(14,165,233,0.16), rgba(99,102,241,0.16) 55%, rgba(251,191,36,0.14))',
          borderColor: 'rgba(56,189,248,0.38)',
          padding: 24,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 18,
          }}
        >
          <div style={{ flex: '1 1 380px' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="pill pill-gold">
                <Sparkles size={13} /> پلاندانەری زیرەکی وزاری ٢٠٢٦–٢٠٢٧
              </span>
              <span className="pill pill-blue">هەموو ٢٢ کەرتی بەشەکانی ١ تا ٧</span>
              <span className="pill pill-emerald">تەرکیزی تایبەت لەسەر بەشی ٦ (٢٣٪)</span>
            </div>
            <h1 style={{ fontSize: 24, marginBottom: 6 }}>
              نەخشەی ڕۆژانەی گەیشتن بە ١٠٠ی فیزیای وزاری
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, maxWidth: 650 }}>
              بەپێی وادەی تاقیکردنەوەکەت و ژمارەی کاتژمێری خوێندنی ڕۆژانەت، سیستەمەکە بە شێوەی زیرەک هەموو
              ٢٢ کەرتەکە، وێنە HDکان، وۆرکشۆپی بەشی شەشەم و تاقیکردنەوەی پێشبینیکراوی ٢٠٢٦–٢٠٢٧ت بۆ دابەش دەکات.
            </p>
          </div>

          {/* Big Countdown Tile */}
          <div
            style={{
              minWidth: 230,
              padding: '16px 22px',
              borderRadius: 18,
              background: 'var(--bg-card)',
              border: '1px solid var(--border-strong)',
              textAlign: 'center',
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div
              style={{
                fontSize: 12,
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                marginBottom: 4,
              }}
            >
              <Flame size={15} color="#fbbf24" />
              ماوە تا تاقیکردنەوەی وزاری
            </div>
            <div
              style={{
                fontSize: 42,
                fontWeight: 800,
                lineHeight: 1.1,
                color: daysRemaining > 14 ? 'var(--accent)' : 'var(--accent-rose)',
              }}
            >
              {daysRemaining}
              <span style={{ fontSize: 15, fontWeight: 700, marginRight: 6, color: 'var(--text-secondary)' }}>
                ڕۆژ
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              {daysRemaining > 0
                ? `${weeksRemaining} هەفتە و ${extraDays} ڕۆژ • کۆی کاتی بەردەست: ${daysRemaining * dailyHours} کاتژمێر`
                : 'وادەی هەڵبژێردراو گەیشتووە — بەرواری نوێ دابنێ'}
            </div>
          </div>
        </div>

        {/* Editable Exam Date + Daily Study Hours Slider + Export PDF */}
        <div
          className="grid-3 no-print"
          style={{
            marginTop: 18,
            paddingTop: 16,
            borderTop: '1px solid var(--border)',
            alignItems: 'center',
          }}
        >
          {/* Date Picker */}
          <div
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: '12px 14px',
            }}
          >
            <label
              htmlFor="wizari-date-input"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                fontWeight: 700,
                color: 'var(--text-secondary)',
                marginBottom: 8,
              }}
            >
              <Calendar size={15} color="#38bdf8" />
              بەرواری تاقیکردنەوەی وزاری
            </label>
            <input
              id="wizari-date-input"
              type="date"
              dir="ltr"
              value={examDateStr}
              onChange={(e) => {
                if (e.target.value) {
                  playClick(soundEnabled);
                  onUpdatePlanner({ examTargetDate: e.target.value });
                }
              }}
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: 10,
                border: '1px solid var(--border-strong)',
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                fontSize: 13.5,
                fontWeight: 700,
              }}
            />
            <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '4px 9px', fontSize: 11.5 }}
                onClick={() => {
                  playClick(soundEnabled);
                  onUpdatePlanner({ examTargetDate: '2027-06-01' });
                }}
              >
                وزاری ٢٠٢٧
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '4px 9px', fontSize: 11.5 }}
                onClick={() => handleSetQuickDays(30)}
              >
                پلانی ٣٠ ڕۆژە
              </button>
            </div>
          </div>

          {/* Daily Hours Slider */}
          <div
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: '12px 14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: 'var(--text-secondary)',
                }}
              >
                <Clock size={15} color="#fbbf24" />
                کاتژمێری خوێندنی ڕۆژانە
              </span>
              <span className="pill pill-gold">{dailyHours} کاتژمێر / ڕۆژ</span>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              step={1}
              value={dailyHours}
              aria-label="کاتژمێری خوێندنی ڕۆژانە"
              onChange={(e) => {
                const hrs = Number(e.target.value);
                playClick(soundEnabled);
                onUpdatePlanner({ plannerDailyHours: hrs });
              }}
              style={{ width: '100%' }}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                color: 'var(--text-muted)',
                marginTop: 4,
              }}
            >
              <span>١ کاتژمێر (ئارام)</span>
              <span>٣ کاتژمێر (هاوسەنگ)</span>
              <span>٦ کاتژمێر (چڕ)</span>
            </div>
          </div>

          {/* Print / Export & Pace Summary */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              justifyContent: 'center',
            }}
          >
            <button type="button" className="btn btn-primary" onClick={handleExportPdf}>
              <Printer size={16} /> چاپکردن / دەرکردنی پلان (PDF)
            </button>
            <div
              style={{
                fontSize: 12,
                padding: '7px 11px',
                borderRadius: 10,
                background: isComfortablePace
                  ? 'rgba(52, 211, 153, 0.12)'
                  : 'rgba(251, 113, 133, 0.12)',
                border: isComfortablePace
                  ? '1px solid rgba(52, 211, 153, 0.35)'
                  : '1px solid rgba(251, 113, 133, 0.35)',
                color: isComfortablePace ? 'var(--accent-emerald)' : 'var(--accent-rose)',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <TrendingUp size={15} style={{ flexShrink: 0 }} />
              {isComfortablePace
                ? `نەخشەکە لە ${roadmap.length} ڕۆژدا تەواو دەبێت (${daysRemaining - roadmap.length} ڕۆژ بۆ پێداچوونەوەی زیادە!)`
                : `پێویستە ڕۆژانە کاتژمێری زیاتر تەرخان بکەیت (${roadmap.length} ڕۆژ پێویستە)`}
            </div>
            {exportStatus && (
              <div style={{ fontSize: 12, color: 'var(--accent-emerald)', fontWeight: 700 }}>
                {exportStatus}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPI Row + Chapter Weight Distribution */}
      <div className="grid-4">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>پێشکەوتنی پلانی ڕۆژانە</span>
            <Target size={18} color="#34d399" />
          </div>
          <div style={{ fontSize: 25, fontWeight: 800, margin: '6px 0' }}>
            {validCheckedCount}{' '}
            <span style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>/ {roadmap.length} ڕۆژ</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${planPercent}%` }} />
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>کەرتە خوێندراوەکانی کتێب</span>
            <BookOpen size={18} color="#38bdf8" />
          </div>
          <div style={{ fontSize: 25, fontWeight: 800, margin: '6px 0' }}>
            {progress.completedSections.length}{' '}
            <span style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>/ {totalSections} کەرت</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${Math.round((progress.completedSections.length / Math.max(1, totalSections)) * 100)}%`,
              }}
            />
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>کۆی کاتی پلانی تەواو</span>
            <Clock size={18} color="#fbbf24" />
          </div>
          <div style={{ fontSize: 25, fontWeight: 800, margin: '6px 0', color: 'var(--accent-gold)' }}>
            {totalPlanHours} <span style={{ fontSize: 14 }}>کاتژمێر</span>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            بە خێرایی {dailyHours} کاتژمێر/ڕۆژ ({roadmap.length} ڕۆژ)
          </span>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>پشکی بەشی ٦ لە پلاندا</span>
            <Award size={18} color="#f43f5e" />
          </div>
          <div style={{ fontSize: 25, fontWeight: 800, margin: '6px 0', color: 'var(--accent-rose)' }}>
            ٢٣٪ <span style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>وزاری</span>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            ٣ کەرت + ٢ وۆرکشۆپی قووڵ تەرخانکراوە
          </span>
        </div>
      </div>

      {/* Chapter 1-7 Weight Bar */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={18} color="#38bdf8" />
            <h2 style={{ fontSize: 15.5 }}>دابەشبوونی کێشی وزاری بەشەکانی ١ تا ٧ لە پلانەکەدا</h2>
          </div>
          <span className="pill pill-rose">بەشەکانی ٨ و ٩ و ١٠ تەرک کراون</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {CHAPTERS.map((ch) => {
            const doneSec = ch.sections.filter((s) =>
              progress.completedSections.includes(s.id)
            ).length;
            const isCh6 = ch.id === 6;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  playClick(soundEnabled);
                  onOpenChapter(ch.id);
                }}
                style={{
                  flex: isCh6 ? '1.5 1 160px' : '1 1 120px',
                  padding: '9px 12px',
                  borderRadius: 12,
                  background: isCh6 ? 'rgba(251, 191, 36, 0.13)' : 'var(--bg-input)',
                  border: isCh6
                    ? '1px solid rgba(251, 191, 36, 0.45)'
                    : '1px solid var(--border)',
                  textAlign: 'right',
                  transition: 'transform 0.15s ease, border-color 0.15s ease',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 4,
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 800, color: ch.color }}>
                    {ch.numberLabel}
                  </span>
                  <span
                    className={`pill ${isCh6 ? 'pill-gold' : 'pill-blue'}`}
                    style={{ fontSize: 11, padding: '1px 7px' }}
                  >
                    {ch.wizariWeightPercent}%
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  {doneSec}/{ch.sections.length} کەرت تەواو
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div className="tabs-bar" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`tab-btn ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => {
              playClick(soundEnabled);
              setFilterMode('all');
            }}
          >
            هەموو ڕۆژەکان ({roadmap.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${filterMode === 'remaining' ? 'active' : ''}`}
            onClick={() => {
              playClick(soundEnabled);
              setFilterMode('remaining');
            }}
          >
            ماوەکان ({roadmap.length - validCheckedCount})
          </button>
          <button
            type="button"
            className={`tab-btn ${filterMode === 'ch6' ? 'active' : ''}`}
            onClick={() => {
              playClick(soundEnabled);
              setFilterMode('ch6');
            }}
          >
            تەرکیزی بەشی ٦ (٢٣٪)
          </button>
          <button
            type="button"
            className={`tab-btn ${filterMode === 'exam' ? 'active' : ''}`}
            onClick={() => {
              playClick(soundEnabled);
              setFilterMode('exam');
            }}
          >
            پێداچوونەوە و تاقیکردنەوە
          </button>
        </div>

        {checkedDays.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ fontSize: 12.5, padding: '7px 12px' }}
            onClick={() => {
              playClick(soundEnabled);
              onUpdatePlanner({ plannerCheckedDays: [] });
            }}
          >
            <RotateCcw size={14} /> سڕینەوەی تیکەکان
          </button>
        )}
      </div>

      {/* Day-by-Day Interactive Study Roadmap */}
      {filteredDays.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <CheckCircle2 size={46} color="#34d399" style={{ marginBottom: 10 }} />
          <h3>ئافەرین! هەموو ڕۆژەکانی ئەم فلتەرەت تەواو کردووە!</h3>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 12 }}
            onClick={() => setFilterMode('all')}
          >
            نیشاندانی هەموو نەخشەکە
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredDays.map((day) => {
            const isChecked = checkedDays.includes(day.dayKey);
            const isExamDay = day.phase === 'exam';
            const isCh6Day = day.phase === 'ch6-focus';

            return (
              <div
                key={day.dayKey}
                className="card"
                style={{
                  padding: '16px 18px',
                  opacity: isChecked ? 0.82 : 1,
                  borderColor: isChecked
                    ? 'rgba(52, 211, 153, 0.45)'
                    : isExamDay
                      ? 'rgba(251, 191, 36, 0.45)'
                      : isCh6Day
                        ? 'rgba(244, 63, 94, 0.35)'
                        : 'var(--border)',
                  background: isChecked
                    ? 'linear-gradient(135deg, rgba(52, 211, 153, 0.08), var(--bg-card))'
                    : isExamDay
                      ? 'linear-gradient(135deg, rgba(251, 191, 36, 0.09), var(--bg-card))'
                      : 'var(--bg-card)',
                }}
              >
                {/* Day Header */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    marginBottom: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleToggleDay(day.dayKey)}
                      aria-label={`تەواوکردنی ڕۆژی ${day.dayNumber}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 12px',
                        borderRadius: 11,
                        fontWeight: 800,
                        fontSize: 13.5,
                        background: isChecked
                          ? 'rgba(52, 211, 153, 0.2)'
                          : 'var(--bg-elevated)',
                        color: isChecked ? 'var(--accent-emerald)' : 'var(--text-primary)',
                        border: isChecked
                          ? '1px solid rgba(52, 211, 153, 0.5)'
                          : '1px solid var(--border-strong)',
                      }}
                    >
                      {isChecked ? (
                        <CheckCircle2 size={17} color="#34d399" />
                      ) : (
                        <Circle size={17} color="#94a3b8" />
                      )}
                      ڕۆژی {day.dayNumber}
                    </button>

                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                      {day.dateLabel}
                    </span>

                    <span
                      className={`pill ${
                        isExamDay
                          ? 'pill-gold'
                          : isCh6Day
                            ? 'pill-rose'
                            : day.phase === 'review'
                              ? 'pill-purple'
                              : 'pill-blue'
                      }`}
                    >
                      {day.phaseLabel}
                    </span>
                  </div>

                  <span className="pill" style={{ fontSize: 12 }}>
                    <Clock size={12} /> نزیکەی {day.totalHours} کاتژمێر
                  </span>
                </div>

                {/* Day Tasks */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {day.tasks.map((task) => {
                    const secDone =
                      task.sectionId !== undefined &&
                      progress.completedSections.includes(task.sectionId);
                    const chObj = task.chapterId
                      ? CHAPTERS.find((c) => c.id === task.chapterId)
                      : undefined;

                    return (
                      <div
                        key={task.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 10,
                          padding: '10px 14px',
                          borderRadius: 12,
                          background: 'var(--bg-input)',
                          border: secDone
                            ? '1px solid rgba(52, 211, 153, 0.35)'
                            : '1px solid var(--border)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: '1 1 320px' }}>
                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 9,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              marginTop: 2,
                              background:
                                task.kind === 'mock-exam'
                                  ? 'rgba(251, 191, 36, 0.18)'
                                  : task.kind === 'diagram'
                                    ? 'rgba(129, 140, 248, 0.18)'
                                    : task.kind === 'ch6-boost'
                                      ? 'rgba(244, 63, 94, 0.18)'
                                      : 'rgba(56, 189, 248, 0.16)',
                              color:
                                task.kind === 'mock-exam'
                                  ? '#fbbf24'
                                  : task.kind === 'diagram'
                                    ? '#818cf8'
                                    : task.kind === 'ch6-boost'
                                      ? '#fb7185'
                                      : chObj?.color ?? '#38bdf8',
                            }}
                          >
                            {task.kind === 'mock-exam' ? (
                              <Award size={17} />
                            ) : task.kind === 'diagram' ? (
                              <ImageIcon size={17} />
                            ) : task.kind === 'ch6-boost' ? (
                              <Flame size={17} />
                            ) : (
                              <BookOpen size={17} />
                            )}
                          </div>

                          <div>
                            <div
                              style={{
                                fontSize: 14,
                                fontWeight: 700,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 7,
                                flexWrap: 'wrap',
                                textDecoration: isChecked ? 'line-through' : 'none',
                              }}
                            >
                              <span>{task.title}</span>
                              {secDone && (
                                <span className="pill pill-emerald" style={{ fontSize: 10.5, padding: '1px 7px' }}>
                                  ✓ خوێندراوە
                                </span>
                              )}
                              {task.badgeText && (
                                <span
                                  className={`pill ${
                                    task.kind === 'ch6-boost' || task.chapterId === 6
                                      ? 'pill-gold'
                                      : task.kind === 'mock-exam'
                                        ? 'pill-rose'
                                        : 'pill-blue'
                                  }`}
                                  style={{ fontSize: 10.5, padding: '1px 7px' }}
                                >
                                  {task.badgeText}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                              {task.subtitle}
                            </div>
                          </div>
                        </div>

                        {task.chapterId && (
                          <button
                            type="button"
                            className="btn btn-secondary no-print"
                            style={{ padding: '6px 12px', fontSize: 12.5 }}
                            onClick={() => {
                              playClick(soundEnabled);
                              onOpenChapter(task.chapterId!);
                            }}
                          >
                            کردنەوەی بەشی {task.chapterId}
                            <ArrowUpLeft size={14} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Official Omitted Chapters Reminder */}
      <div
        className="callout callout-gold"
        style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}
      >
        <AlertTriangle size={19} color="#fbbf24" style={{ flexShrink: 0 }} />
        <span style={{ fontSize: 13, fontWeight: 600 }}>{OMITTED_CHAPTERS_NOTE}</span>
      </div>
    </div>
  );
};
