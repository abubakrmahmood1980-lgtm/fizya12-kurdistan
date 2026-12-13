import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Lightbulb,
  AlertTriangle,
  Sparkles,
  BookOpen,
  PlayCircle,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Brain,
  Printer,
  PenLine,
  Trash2,
  Clock,
  GraduationCap,
  KeyRound,
  HelpCircle,
  Calculator,
  Layers,
  Award,
  Eye,
  RotateCcw,
  Compass,
  Check,
  X,
} from 'lucide-react';
import { CHAPTERS } from '../data/chapters';
import { DIAGRAMS_META } from '../data/diagramsMeta';
import { SELF_STUDY_GUIDES } from '../data/selfStudyGuides';
import { SIMULATIONS } from '../components/simulations/SimulationRegistry';
import { DiagramArt } from '../components/diagrams/DiagramArt';
import { MathBlock, MathText } from '../components/MathText';
import { playClick, playCorrect, playLevelUp, playWrong } from '../utils/soundEngine';
import { ChapterId, UserProgress } from '../types';

interface ChaptersPageProps {
  selectedChapter: ChapterId;
  onSelectChapter: (id: ChapterId) => void;
  initialSectionId?: string;
  progress: UserProgress;
  onToggleSectionDone: (sectionId: string) => void;
  onToggleFeynman: (sectionId: string) => void;
  onSaveNote: (sectionId: string, note: string) => void;
  onEarnXp?: (amount: number) => void;
  onNavigate?: (tab: string, chapterId?: ChapterId, sectionId?: string) => void;
}

type LessonStage = 1 | 2 | 3 | 4;

// Map bonus V2 simulations to their matching sections seamlessly without mutating data files
const BONUS_SECTION_SIMS: Record<string, string[]> = {
  '2-2': ['sim-ch2-pulley'],
  '2-3': ['sim-ch2-pulley'],
  '3-1': ['sim-ch3-pendulum'],
  '3-2': ['sim-ch3-pendulum'],
  '5-2': ['sim-ch5-wires'],
  '5-3': ['sim-ch5-wires'],
  '6-2': ['sim-ch6-transformer'],
  '6-3': ['sim-ch6-transformer'],
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const STAGE_DEFS: { stage: LessonStage; numLabel: string; title: string }[] = [
  { stage: 1, numLabel: '١', title: 'لە سفرەوە و شەرح' },
  { stage: 2, numLabel: '٢', title: 'یاساکان و شیکاری' },
  { stage: 3, numLabel: '٣', title: 'وێنە HD و تاقیگە' },
  { stage: 4, numLabel: '٤', title: 'تەڵە و پشکنینی تێگەیشتن' },
];

export const ChaptersPage: React.FC<ChaptersPageProps> = ({
  selectedChapter,
  onSelectChapter,
  initialSectionId,
  progress,
  onToggleSectionDone,
  onToggleFeynman,
  onSaveNote,
  onEarnXp,
  onNavigate,
}) => {
  const chapter = CHAPTERS.find((c) => c.id === selectedChapter) || CHAPTERS[0];

  const [secIdx, setSecIdx] = useState(0);
  const [activeStage, setActiveStage] = useState<LessonStage>(1);
  const [visitedStages, setVisitedStages] = useState<Record<string, LessonStage[]>>({});
  const [showAllMode, setShowAllMode] = useState(false);

  // Stage 1: Q&A accordion open map (keyed by `${sectionId}-${idx}`)
  const [openQAs, setOpenQAs] = useState<Record<string, boolean>>({});
  // Stage 2: Guided example progressive reveal count (keyed by example.id)
  const [revealedSteps, setRevealedSteps] = useState<Record<string, number>>({});
  // Stage 3: Inline simulation picker
  const [activeSimId, setActiveSimId] = useState<string | null>(null);
  // Stage 4: Interactive 3-question checkpoint state
  const [checkpointAnswers, setCheckpointAnswers] = useState<Record<string, number>>({});
  const [checkpointHints, setCheckpointHints] = useState<Record<string, boolean>>({});
  const [checkpointAwarded, setCheckpointAwarded] = useState<Record<string, boolean>>({});

  const [xpBanner, setXpBanner] = useState<{ xp: string; text: string } | null>(null);
  const [printMsg, setPrintMsg] = useState('');

  // Flatten all 22 sections across Ch 1-7 for seamless Prev/Next progression
  const flatSections = useMemo(
    () =>
      CHAPTERS.flatMap((ch) =>
        ch.sections.map((sec, idx) => ({
          chId: ch.id,
          secIdx: idx,
          section: sec,
          chapterLabel: ch.numberLabel,
        }))
      ),
    []
  );

  // Sync section index when chapter or deep-linked initialSectionId changes
  useEffect(() => {
    if (initialSectionId) {
      const idx = chapter.sections.findIndex((s) => s.id === initialSectionId);
      if (idx >= 0) {
        setSecIdx(idx);
        setActiveStage(1);
        return;
      }
    }
    setSecIdx(0);
    setActiveStage(1);
  }, [chapter.id, initialSectionId, chapter.sections]);

  const safeIdx = secIdx < chapter.sections.length ? secIdx : 0;
  const section = chapter.sections[safeIdx];
  const guide = SELF_STUDY_GUIDES[section.id];
  const isDone = progress.completedSections.includes(section.id);
  const isFeynman = progress.feynmanChecked.includes(section.id);
  const sectionNote = progress.sectionNotes?.[section.id] || '';

  const globalIdx = useMemo(
    () => flatSections.findIndex((item) => item.section.id === section.id),
    [flatSections, section.id]
  );
  const prevItem = globalIdx > 0 ? flatSections[globalIdx - 1] : null;
  const nextItem =
    globalIdx >= 0 && globalIdx < flatSections.length - 1 ? flatSections[globalIdx + 1] : null;

  // Reset per-section transient UI on section change & open first Q&A by default
  useEffect(() => {
    setActiveSimId(null);
    setPrintMsg('');
    setOpenQAs((prev) => {
      const firstKey = `${section.id}-0`;
      if (prev[firstKey] !== undefined) return prev;
      return { ...prev, [firstKey]: true };
    });
    setVisitedStages((prev) => {
      const existing = prev[section.id] || [];
      if (existing.includes(1)) return prev;
      return { ...prev, [section.id]: [...existing, 1] };
    });
  }, [chapter.id, section.id]);

  const scrollToTop = () => {
    const scroller = document.querySelector('.content-area');
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectStage = (st: LessonStage) => {
    playClick(progress.soundEnabled);
    setActiveStage(st);
    setVisitedStages((prev) => {
      const existing = prev[section.id] || [];
      if (existing.includes(st)) return prev;
      return { ...prev, [section.id]: [...existing, st] };
    });
    scrollToTop();
  };

  const jumpToFlatSection = (target: { chId: ChapterId; secIdx: number; section: { id: string } }) => {
    playClick(progress.soundEnabled);
    if (target.chId !== chapter.id) {
      if (onNavigate) {
        onNavigate('chapters', target.chId, target.section.id);
        return;
      }
      onSelectChapter(target.chId);
    }
    setSecIdx(target.secIdx);
    setActiveStage(1);
    setActiveSimId(null);
    scrollToTop();
  };

  const relatedDiags = useMemo(
    () => DIAGRAMS_META.filter((d) => section.relatedDiagrams.includes(d.id)),
    [section.relatedDiagrams]
  );

  const relatedSims = useMemo(() => {
    const ids = Array.from(
      new Set([...section.relatedSimulations, ...(BONUS_SECTION_SIMS[section.id] || [])])
    );
    return SIMULATIONS.filter((s) => ids.includes(s.id));
  }, [section.id, section.relatedSimulations]);

  const activeSim = relatedSims.find((s) => s.id === activeSimId) || null;

  const checkpoints = guide?.checkpoints || [];
  const checkpointCorrectCount = checkpoints.filter(
    (cp) => checkpointAnswers[cp.id] === cp.correctIndex
  ).length;
  const checkpointAnsweredCount = checkpoints.filter(
    (cp) => checkpointAnswers[cp.id] !== undefined
  ).length;
  const checkpointAllPerfect =
    checkpoints.length > 0 && checkpointCorrectCount === checkpoints.length;

  const handleAnswerCheckpoint = (cpId: string, optIdx: number, correctIndex: number) => {
    if (checkpointAnswers[cpId] !== undefined) return;
    const isRight = optIdx === correctIndex;
    const nextAnswers = { ...checkpointAnswers, [cpId]: optIdx };
    setCheckpointAnswers(nextAnswers);

    const newCorrectTotal = checkpoints.filter(
      (cp) => nextAnswers[cp.id] === cp.correctIndex
    ).length;

    if (
      isRight &&
      checkpoints.length > 0 &&
      newCorrectTotal === checkpoints.length &&
      !checkpointAwarded[section.id]
    ) {
      playLevelUp(progress.soundEnabled);
      setCheckpointAwarded((prev) => ({ ...prev, [section.id]: true }));
      onEarnXp?.(15);
      setXpBanner({ xp: '+15 XP', text: 'پشکنینی کەرت ١٠٠٪ تەواو بوو!' });
      window.setTimeout(() => setXpBanner(null), 3200);
    } else if (isRight) {
      playCorrect(progress.soundEnabled);
    } else {
      playWrong(progress.soundEnabled);
    }
  };

  const handleResetCheckpoint = () => {
    playClick(progress.soundEnabled);
    setCheckpointAnswers((prev) => {
      const next = { ...prev };
      checkpoints.forEach((cp) => {
        delete next[cp.id];
      });
      return next;
    });
    setCheckpointHints((prev) => {
      const next = { ...prev };
      checkpoints.forEach((cp) => {
        delete next[cp.id];
      });
      return next;
    });
  };

  const handleToggleDone = () => {
    if (!isDone) {
      playLevelUp(progress.soundEnabled);
      setXpBanner({ xp: '+25 XP', text: 'کەرتەکە تەواو کرا!' });
      window.setTimeout(() => setXpBanner(null), 2800);
    } else {
      playClick(progress.soundEnabled);
    }
    onToggleSectionDone(section.id);
  };

  const handleToggleFeynmanClick = () => {
    if (!isFeynman) {
      playCorrect(progress.soundEnabled);
    } else {
      playClick(progress.soundEnabled);
    }
    onToggleFeynman(section.id);
  };

  const handlePrintSection = async () => {
    playClick(progress.soundEnabled);
    const wasShowAll = showAllMode;
    if (!wasShowAll) {
      setShowAllMode(true);
      await new Promise((resolve) => window.setTimeout(resolve, 120));
    }
    if (window.fizyaDesktop?.exportPdf) {
      const res = await window.fizyaDesktop.exportPdf(`fizya12-section-${section.id}.pdf`);
      if (res?.ok) {
        setPrintMsg('پۆختەی تەواوی کەرتەکە وەک PDF هەڵگیرا ✓');
        window.setTimeout(() => setPrintMsg(''), 3500);
      }
    } else {
      window.print();
    }
    if (!wasShowAll) {
      setShowAllMode(false);
    }
  };

  const storyParagraphs = useMemo(() => {
    if (!guide?.fromZeroStory) return [];
    return guide.fromZeroStory
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [guide]);

  const showStage = (st: LessonStage) => showAllMode || activeStage === st;
  const visitedList = visitedStages[section.id] || [1];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Chapter Selector Tabs */}
      <div className="tabs-bar no-print" style={{ marginBottom: 0 }}>
        {CHAPTERS.map((ch) => (
          <button
            key={ch.id}
            className={`tab-btn ${ch.id === chapter.id ? 'active' : ''}`}
            onClick={() => {
              playClick(progress.soundEnabled);
              onSelectChapter(ch.id);
              setSecIdx(0);
              setActiveStage(1);
              setActiveSimId(null);
            }}
          >
            {ch.numberLabel}: {ch.title.split(' ')[0]}
          </button>
        ))}
      </div>

      {/* Compact Chapter Banner + Section Sub-Tabs */}
      <div className="card" style={{ borderRight: `4px solid ${chapter.color}`, padding: '18px 22px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
              <span className="pill pill-blue">{chapter.numberLabel}</span>
              <span className="pill pill-gold">{chapter.wizariAvgQuestions}</span>
              <span className="pill">{chapter.pages}</span>
            </div>
            <h1 style={{ fontSize: 21 }}>{chapter.title}</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 3 }}>
              {chapter.overview}
            </p>
          </div>
        </div>

        {/* Section Sub-Tabs */}
        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {chapter.sections.map((s, idx) => {
            const done = progress.completedSections.includes(s.id);
            const hasNote = Boolean(progress.sectionNotes?.[s.id]?.trim());
            return (
              <button
                key={s.id}
                className={`btn ${idx === safeIdx ? 'btn-primary' : 'btn-ghost'}`}
                style={{ padding: '7px 13px', fontSize: 13 }}
                onClick={() => {
                  playClick(progress.soundEnabled);
                  setSecIdx(idx);
                  setActiveStage(1);
                  setActiveSimId(null);
                }}
              >
                {done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                <span>{s.title}</span>
                {hasNote && <PenLine size={12} style={{ opacity: 0.75 }} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Personal Tutor Classroom Card */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Section Title + Reading Time + Action Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            paddingBottom: 14,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <h2 style={{ fontSize: 20, marginBottom: 4 }}>{section.title}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: 12.5, color: 'var(--text-muted)' }}>
              <span>کتێبی فەرمی: {section.pages}</span>
              <span>•</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--accent)', fontWeight: 700 }}>
                <Clock size={13} />
                <span>~</span>
                <span dir="ltr">{guide?.studyMinutes ?? 18}</span>
                <span>خولەک خوێندن</span>
              </span>
            </div>
          </div>

          <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {xpBanner && (
              <span className="pill pill-gold">
                <span dir="ltr">{xpBanner.xp}</span>
                <span>•</span>
                <span>{xpBanner.text}</span>
              </span>
            )}
            {printMsg && <span className="pill pill-emerald">{printMsg}</span>}

            <button
              className={`btn ${showAllMode ? 'btn-secondary' : 'btn-ghost'}`}
              style={{ padding: '7px 12px', fontSize: 12.5 }}
              onClick={() => {
                playClick(progress.soundEnabled);
                setShowAllMode((v) => !v);
              }}
              title="گۆڕین لە نێوان شێوازی ٤ قۆناغ و بینینی هەموو کەرتەکە بەیەکەوە"
            >
              <Eye size={15} />
              <span>{showAllMode ? 'شێوازی ٤ قۆناغ' : 'بینینی هەموو کەرتەکە'}</span>
            </button>

            <button
              className="btn btn-ghost"
              style={{ padding: '7px 12px', fontSize: 12.5 }}
              onClick={handlePrintSection}
              title="چاپکردن یان هەناردەکردنی پۆختەی تەواوی ئەم کەرتە بە PDF"
            >
              <Printer size={15} />
              <span>چاپ / PDF</span>
            </button>

            <button
              className={`btn ${isDone ? 'btn-emerald' : 'btn-primary'}`}
              style={{ padding: '7px 14px', fontSize: 13 }}
              onClick={handleToggleDone}
            >
              <CheckCircle2 size={15} />
              {isDone ? (
                'ئەم کەرتەت تەواو کردووە ✓'
              ) : (
                <>
                  نیشانەکردن وەک تەواوکراو <span dir="ltr">(+25 XP)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 4-Stage Segmented Stepper (Hidden in Show-All mode) */}
        {!showAllMode && (
          <div className="lesson-stepper no-print" role="tablist" aria-label="قۆناغەکانی خوێندنی کەرت">
            {STAGE_DEFS.map((item) => {
              const isActive = activeStage === item.stage;
              const isStageComplete =
                item.stage === 4
                  ? checkpointAllPerfect
                  : visitedList.includes(item.stage) && activeStage !== item.stage;
              return (
                <button
                  key={item.stage}
                  role="tab"
                  aria-selected={isActive}
                  className={`lesson-step-btn ${isActive ? 'active' : ''}`}
                  onClick={() => selectStage(item.stage)}
                >
                  <span className="step-num">{item.numLabel}</span>
                  <span>{item.title}</span>
                  {isStageComplete && <span className="step-done-dot" title="خوێندراوە" />}
                </button>
              );
            })}
          </div>
        )}

        {/* ================================================================
            STAGE 1: FROM ZERO & PERSONAL TUTOR EXPLANATION
            ================================================================ */}
        {showStage(1) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {showAllMode && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="pill pill-blue">قۆناغی ١</span>
                <h3 style={{ fontSize: 16 }}>لە سفرەوە و شەرحی مامۆستا</h3>
              </div>
            )}

            {/* Golden Intuition */}
            <div className="callout callout-emerald" style={{ margin: 0 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontWeight: 800,
                  color: 'var(--accent-emerald)',
                  marginBottom: 6,
                }}
              >
                <Lightbulb size={18} /> فیکرەی زێڕین بۆ تێگەیشتنی خێرا
              </div>
              <p style={{ fontSize: 14.5 }}>
                <MathText text={section.goldenIntuition} />
              </p>
            </div>

            {/* Personal Tutor Narrative Story */}
            {storyParagraphs.length > 0 && (
              <div className="tutor-story-card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontWeight: 800,
                    color: 'var(--accent)',
                    marginBottom: 10,
                    fontSize: 15,
                  }}
                >
                  <GraduationCap size={20} />
                  <span>شەرحی مامۆستا لە سفرەوە — بێ پێویستی بە کتێب</span>
                </div>
                {storyParagraphs.map((para, i) => (
                  <p key={i}>
                    <MathText text={para} />
                  </p>
                ))}
              </div>
            )}

            {/* Core Concepts Grid */}
            <div className="grid-2">
              {section.coreConcepts.map((block, idx) => (
                <div key={idx} className="card" style={{ background: 'var(--bg-input)', padding: 16 }}>
                  <h3
                    style={{
                      fontSize: 15,
                      color: 'var(--accent)',
                      marginBottom: 10,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <BookOpen size={15} /> {block.heading}
                  </h3>
                  <ul
                    style={{
                      paddingRight: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      fontSize: 14,
                    }}
                  >
                    {block.points.map((pt, pIdx) => (
                      <li key={pIdx}>
                        <MathText text={pt} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Expandable Textbook Conceptual Q&A Accordion ("بۆچی و چۆن؟") */}
            {guide && guide.whyAndHowQA.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <HelpCircle size={18} color="var(--accent)" />
                    پرسیارە تێگەیشتن و بۆچییەکانی کتێب و مەلزەمە
                  </h3>
                  {!showAllMode && (
                    <button
                      className="btn btn-ghost no-print"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => {
                        playClick(progress.soundEnabled);
                        const allOpen = guide.whyAndHowQA.every((_, i) => openQAs[`${section.id}-${i}`]);
                        const next: Record<string, boolean> = { ...openQAs };
                        guide.whyAndHowQA.forEach((_, i) => {
                          next[`${section.id}-${i}`] = !allOpen;
                        });
                        setOpenQAs(next);
                      }}
                    >
                      {guide.whyAndHowQA.every((_, i) => openQAs[`${section.id}-${i}`])
                        ? 'داخستنی هەموویان'
                        : 'کردنەوەی هەموویان'}
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {guide.whyAndHowQA.map((qa, idx) => {
                    const key = `${section.id}-${idx}`;
                    const isOpen = showAllMode || Boolean(openQAs[key]);
                    return (
                      <div key={key} className={`qa-card ${isOpen ? 'open' : ''}`}>
                        <button
                          className="qa-card-trigger"
                          onClick={() => {
                            playClick(progress.soundEnabled);
                            setOpenQAs((p) => ({ ...p, [key]: !isOpen }));
                          }}
                        >
                          <span style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                            <span
                              style={{
                                fontSize: 11.5,
                                fontWeight: 800,
                                color: 'var(--accent)',
                                background: 'var(--accent-soft)',
                                padding: '2px 8px',
                                borderRadius: 6,
                                flexShrink: 0,
                                marginTop: 2,
                              }}
                            >
                              پ {idx + 1}
                            </span>
                            <span>
                              <MathText text={qa.question} />
                            </span>
                          </span>
                          {isOpen ? <ChevronUp size={17} style={{ flexShrink: 0 }} /> : <ChevronDown size={17} style={{ flexShrink: 0 }} />}
                        </button>
                        {isOpen && (
                          <div className="qa-card-body">
                            <MathText text={qa.answer} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Textbook Science Highlights & Quick Labs */}
            {section.highlights && section.highlights.length > 0 && (
              <div className="callout callout-gold" style={{ margin: 0 }}>
                {section.highlights.map((hl, i) => (
                  <div key={i}>
                    <h4 style={{ color: 'var(--accent-gold)', marginBottom: 4 }}>{hl.title}</h4>
                    <p style={{ fontSize: 13.5, marginBottom: 6 }}>
                      <MathText text={hl.summary} />
                    </p>
                    <ul style={{ paddingRight: 18, fontSize: 13 }}>
                      {hl.keyFacts.map((kf, kfi) => (
                        <li key={kfi}>
                          <MathText text={kf} />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {!showAllMode && (
              <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn btn-primary" onClick={() => selectStage(2)}>
                  <span>قۆناغی داهاتوو: یاساکان و شیکاری</span>
                  <ChevronLeft size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            STAGE 2: KEYWORD DECODER, FORMULAS & GUIDED STEP-BY-STEP EXAMPLES
            ================================================================ */}
        {showStage(2) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {showAllMode && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                <span className="pill pill-blue">قۆناغی ٢</span>
                <h3 style={{ fontSize: 16 }}>یاساکان، کلیلە وشە و نموونەی هەنگاو بە هەنگاو</h3>
              </div>
            )}

            {/* Keyword Decoder Grid */}
            {guide && guide.keywordDecoder.length > 0 && (
              <div>
                <h3
                  style={{
                    fontSize: 16,
                    marginBottom: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <KeyRound size={17} color="var(--accent)" />
                  کلیلە وشەکانی پرسیار — کەی چی بنووسیت؟
                </h3>
                <div className="keyword-decoder-grid">
                  {guide.keywordDecoder.map((kw, i) => (
                    <div key={i} className="keyword-card">
                      <div className="keyword-phrase">
                        «<MathText text={kw.phrase} />»
                      </div>
                      <div className="keyword-meaning">
                        <MathText text={kw.meaning} />
                      </div>
                      <div className="keyword-tip">
                        <MathText text={kw.tip} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* How to Choose the Right Formula Callout */}
            {guide && guide.howToChooseFormula.length > 0 && (
              <div className="callout" style={{ margin: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontWeight: 800,
                    color: 'var(--accent)',
                    marginBottom: 8,
                  }}
                >
                  <Compass size={17} /> چۆن یاسای ڕاست هەڵبژێریت؟
                </div>
                <ul style={{ paddingRight: 18, display: 'flex', flexDirection: 'column', gap: 7, fontSize: 14 }}>
                  {guide.howToChooseFormula.map((rule, i) => (
                    <li key={i}>
                      <MathText text={rule} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Formula Cards + Solver Shortcut */}
            {section.formulas.length > 0 && (
              <div>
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
                  <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Sparkles size={17} color="var(--accent-gold)" /> یاساکان، یەکە هاوتاکان و ڕێژەکان
                  </h3>
                  {onNavigate && (
                    <button
                      className="btn btn-secondary no-print"
                      style={{ padding: '6px 12px', fontSize: 12.5 }}
                      onClick={() => onNavigate('solver')}
                    >
                      <Calculator size={15} />
                      <span>تاقیکردنەوە لە شیکارکەری یاساکان</span>
                    </button>
                  )}
                </div>

                <div className="grid-2">
                  {section.formulas.map((f) => (
                    <div key={f.id} className="card" style={{ background: 'var(--bg-input)', padding: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 14.5 }}>{f.name}</strong>
                        <span className="pill pill-blue">{f.unit}</span>
                      </div>
                      <MathBlock latex={f.latex} display />
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>
                        <MathText text={f.variables} />
                      </p>
                      {f.equivalentUnits && (
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 6,
                            alignItems: 'center',
                            marginTop: 6,
                          }}
                        >
                          <span style={{ fontSize: 12, color: 'var(--accent-emerald)', fontWeight: 700 }}>
                            یەکەی هاوتا:
                          </span>
                          {f.equivalentUnits.map((eu, i) => (
                            <span key={i} className="pill pill-emerald">
                              <MathBlock latex={eu} />
                            </span>
                          ))}
                        </div>
                      )}
                      {f.proportions && (
                        <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--text-primary)' }}>
                          {f.proportions.map((pr, i) => (
                            <div key={i} style={{ marginTop: 3 }}>
                              • <MathText text={pr} />
                            </div>
                          ))}
                        </div>
                      )}
                      {f.trap && (
                        <div
                          className="callout callout-rose"
                          style={{ padding: '8px 12px', marginTop: 10, fontSize: 12.5 }}
                        >
                          <strong>تەڵە: </strong>
                          <MathText text={f.trap} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Guided Step-by-Step Worked Examples */}
            {section.examples.length > 0 && (
              <div>
                <h3 style={{ fontSize: 16, marginBottom: 10 }}>
                  نموونەی شیکارکراو (هەنگاو بە هەنگاو بیر بکەرەوە پێش بینینی وەڵام)
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {section.examples.map((ex) => {
                    const totalSteps = ex.steps.length;
                    const shownCount = showAllMode ? totalSteps : (revealedSteps[ex.id] ?? 0);
                    const allShown = shownCount >= totalSteps;
                    return (
                      <div key={ex.id} className="card" style={{ background: 'var(--bg-input)', padding: 18 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: 15 }}>{ex.title}</strong>
                            {ex.source && <span className="pill pill-gold">{ex.source}</span>}
                          </div>
                          {!showAllMode && (
                            <span dir="ltr" style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 700 }}>
                              {shownCount} / {totalSteps}
                            </span>
                          )}
                        </div>

                        <p style={{ marginTop: 10, fontSize: 14.5 }}>
                          <MathText text={ex.problem} />
                        </p>

                        {/* Givens */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 10 }}>
                          {ex.givens.map((g, gi) => (
                            <span key={gi} className="pill pill-blue">
                              <MathText text={g} />
                            </span>
                          ))}
                        </div>

                        {/* Progressive Step Reveal Controls */}
                        {!showAllMode && (
                          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                            {!allShown && (
                              <button
                                className="btn btn-primary"
                                style={{ padding: '6px 13px', fontSize: 12.5 }}
                                onClick={() => {
                                  playClick(progress.soundEnabled);
                                  setRevealedSteps((prev) => ({
                                    ...prev,
                                    [ex.id]: Math.min(totalSteps, (prev[ex.id] ?? 0) + 1),
                                  }));
                                }}
                              >
                                پیشاندانی هەنگاوی داهاتوو (<span dir="ltr">{shownCount + 1}/{totalSteps}</span>)
                              </button>
                            )}
                            {!allShown ? (
                              <button
                                className="btn btn-ghost"
                                style={{ padding: '6px 12px', fontSize: 12.5 }}
                                onClick={() => {
                                  playClick(progress.soundEnabled);
                                  setRevealedSteps((prev) => ({ ...prev, [ex.id]: totalSteps }));
                                }}
                              >
                                هەموو شیکارەکە نیشان بدە
                              </button>
                            ) : (
                              <button
                                className="btn btn-ghost"
                                style={{ padding: '6px 12px', fontSize: 12.5 }}
                                onClick={() => {
                                  playClick(progress.soundEnabled);
                                  setRevealedSteps((prev) => ({ ...prev, [ex.id]: 0 }));
                                }}
                              >
                                <RotateCcw size={13} /> شاردنەوە بۆ ڕاهێنانەوە
                              </button>
                            )}
                          </div>
                        )}

                        {/* Revealed Steps */}
                        {shownCount > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                            {ex.steps.slice(0, shownCount).map((st, si) => (
                              <div key={si} className="guided-step">
                                <span
                                  style={{
                                    width: 24,
                                    height: 24,
                                    borderRadius: '50%',
                                    background: 'var(--accent-soft)',
                                    color: 'var(--accent)',
                                    fontSize: 12,
                                    fontWeight: 800,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                    marginTop: 2,
                                  }}
                                >
                                  {si + 1}
                                </span>
                                <div style={{ fontSize: 14 }}>
                                  <MathText text={st} />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {allShown && (
                          <div className="callout callout-emerald" style={{ padding: '10px 14px', marginTop: 12, marginBottom: 0 }}>
                            <strong>وەڵامی کۆتایی: </strong>
                            <MathText text={ex.answer} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {!showAllMode && (
              <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <button className="btn btn-ghost" onClick={() => selectStage(1)}>
                  <ChevronRight size={16} />
                  <span>گەڕانەوە بۆ قۆناغی ١</span>
                </button>
                <button className="btn btn-primary" onClick={() => selectStage(3)}>
                  <span>قۆناغی داهاتوو: وێنە HD و تاقیگە</span>
                  <ChevronLeft size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            STAGE 3: HD DIAGRAMS & INTERACTIVE 60FPS SIMULATIONS
            ================================================================ */}
        {showStage(3) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {showAllMode && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                <span className="pill pill-blue">قۆناغی ٣</span>
                <h3 style={{ fontSize: 16 }}>وێنە HDەکانی کتێب و تاقیگەی مۆشنگرافی</h3>
              </div>
            )}

            {/* Related Redrawn HD Diagrams */}
            {relatedDiags.length > 0 && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    marginBottom: 10,
                  }}
                >
                  <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ImageIcon size={18} color="var(--accent)" /> وێنە سەرلەنوێ کێشراوەکانی ئەم کەرتە
                  </h3>
                  {onNavigate && (
                    <button
                      className="btn btn-secondary no-print"
                      style={{ padding: '6px 12px', fontSize: 12.5 }}
                      onClick={() => onNavigate('diagrams')}
                    >
                      <ImageIcon size={14} /> کردنەوە لە ستۆدیۆی وێنە HD (زووم و نووسین)
                    </button>
                  )}
                </div>

                <div className={relatedDiags.length > 1 ? 'grid-2' : ''}>
                  {relatedDiags.map((d) => (
                    <div key={d.id} className="card" style={{ background: 'var(--bg-input)', padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, gap: 8 }}>
                        <strong style={{ fontSize: 14 }}>
                          <MathText text={d.title} />
                        </strong>
                        <span className="pill pill-blue">{d.figureNumber}</span>
                      </div>
                      <div className="diagram-canvas-wrap">
                        <DiagramArt id={d.id} />
                      </div>
                      <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 8 }}>
                        <MathText text={d.wizariFocus} />
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive 60fps Simulations Picker */}
            {relatedSims.length > 0 && (
              <div className="card no-print" style={{ background: 'var(--bg-input)' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                    <PlayCircle size={20} color="var(--accent-2)" />
                    <div>
                      <h3 style={{ fontSize: 15.5 }}>
                        مۆشنگرافی و سیمولەیشنە پەیوەندیدارەکان (<span dir="ltr">{relatedSims.length}</span>)
                      </h3>
                      <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        {activeSim
                          ? `${activeSim.title} — ${activeSim.subtitle}`
                          : 'کرتە لەسەر هەر سیمولەیشنێک بکە بۆ تاقیکردنەوەی زیندوو لەناو وانەکەدا'}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {onNavigate && (
                      <button
                        className="btn btn-ghost"
                        style={{ padding: '6px 11px', fontSize: 12.5 }}
                        onClick={() => onNavigate('motion')}
                      >
                        تاقیگەی تەواو
                      </button>
                    )}
                    {activeSim ? (
                      <button
                        className="btn btn-ghost"
                        onClick={() => {
                          playClick(progress.soundEnabled);
                          setActiveSimId(null);
                        }}
                      >
                        داخستنی سیمولەیشن
                      </button>
                    ) : (
                      <button
                        className="btn btn-primary"
                        onClick={() => {
                          playClick(progress.soundEnabled);
                          setActiveSimId(relatedSims[0].id);
                        }}
                      >
                        <PlayCircle size={15} /> کردنەوەی سیمولەیشن
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  {relatedSims.map((sim) => {
                    const selected = activeSimId === sim.id;
                    return (
                      <button
                        key={sim.id}
                        className={`btn ${selected ? 'btn-gold' : 'btn-secondary'}`}
                        style={{ fontSize: 13 }}
                        onClick={() => {
                          playClick(progress.soundEnabled);
                          setActiveSimId(selected ? null : sim.id);
                        }}
                      >
                        <PlayCircle size={15} />
                        {sim.title}
                      </button>
                    );
                  })}
                </div>

                {activeSim && (
                  <div key={activeSim.id} style={{ marginTop: 14 }}>
                    {React.createElement(activeSim.component)}
                  </div>
                )}
              </div>
            )}

            {relatedDiags.length === 0 && relatedSims.length === 0 && (
              <div className="card" style={{ background: 'var(--bg-input)', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>
                  دەتوانیت هەموو ٢٨ وێنەی HD و ١٨ سیمولەیشنی زیندوو لە ستۆدیۆکانی تاقیگەدا ببینیت.
                </p>
                {onNavigate && (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                    <button className="btn btn-secondary" onClick={() => onNavigate('diagrams')}>
                      ستۆدیۆی وێنە HD
                    </button>
                    <button className="btn btn-secondary" onClick={() => onNavigate('motion')}>
                      تاقیگەی مۆشنگرافی
                    </button>
                  </div>
                )}
              </div>
            )}

            {!showAllMode && (
              <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <button className="btn btn-ghost" onClick={() => selectStage(2)}>
                  <ChevronRight size={16} />
                  <span>گەڕانەوە بۆ قۆناغی ٢</span>
                </button>
                <button className="btn btn-primary" onClick={() => selectStage(4)}>
                  <span>قۆناغی داهاتوو: تەڵە و پشکنینی تێگەیشتن</span>
                  <ChevronLeft size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            STAGE 4: WIZARI TRAPS, 3-Q CHECKPOINT, DEEP LINKS & NOTES
            ================================================================ */}
        {showStage(4) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {showAllMode && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                <span className="pill pill-blue">قۆناغی ٤</span>
                <h3 style={{ fontSize: 16 }}>تەڵە وزارییەکان، پشکنینی تێگەیشتن و تێبینی تایبەت</h3>
              </div>
            )}

            {/* Wizari Traps + Solving Strategy */}
            <div className="grid-2">
              <div className="callout callout-rose" style={{ margin: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontWeight: 800,
                    color: 'var(--accent-rose)',
                    marginBottom: 8,
                  }}
                >
                  <AlertTriangle size={17} /> تەڵە وزارییەکان (زۆر وریا بە!)
                </div>
                <ul
                  style={{
                    paddingRight: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 7,
                    fontSize: 13.5,
                  }}
                >
                  {section.wizariTraps.map((t, i) => (
                    <li key={i}>
                      <MathText text={t} />
                    </li>
                  ))}
                </ul>
              </div>

              <div className="callout" style={{ margin: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontWeight: 800,
                    color: 'var(--accent)',
                    marginBottom: 8,
                  }}
                >
                  <Brain size={17} /> ستراتیژی شیکارکردنی خێرا
                </div>
                <ul
                  style={{
                    paddingRight: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 7,
                    fontSize: 13.5,
                  }}
                >
                  {section.solvingStrategy.map((s, i) => (
                    <li key={i}>
                      <MathText text={s} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Interactive 3-Question Section Mastery Checkpoint */}
            {checkpoints.length > 0 && (
              <div className="checkpoint-box">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    paddingBottom: 10,
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CheckCircle2 size={18} color="var(--accent-emerald)" />
                      پشکنینی تێگەیشتنی ئەم کەرتە (<span dir="ltr">{checkpoints.length}</span> پرسیار)
                    </h3>
                    <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      هەر ٣ پرسیارەکە بە ڕاستی وەڵام بدەرەوە بۆ وەرگرتنی{' '}
                      <span dir="ltr" style={{ fontWeight: 700, color: 'var(--accent-gold)' }}>
                        +15 XP
                      </span>
                    </p>
                  </div>

                  <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      className={`pill ${
                        checkpointAllPerfect
                          ? 'pill-emerald'
                          : checkpointAnsweredCount > 0
                          ? 'pill-blue'
                          : ''
                      }`}
                    >
                      ئەنجام:{' '}
                      <span dir="ltr">
                        {checkpointCorrectCount} / {checkpoints.length}
                      </span>
                    </span>
                    {checkpointAnsweredCount > 0 && (
                      <button
                        className="btn btn-ghost"
                        style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={handleResetCheckpoint}
                      >
                        <RotateCcw size={13} /> تاقیکردنەوە دیسان
                      </button>
                    )}
                  </div>
                </div>

                {checkpointAllPerfect && (
                  <div className="callout callout-emerald" style={{ margin: 0, padding: '10px 14px' }}>
                    <strong>ئافەرین!</strong> هەر ٣ پرسیاری پشکنینی ئەم کەرتەت بە ڕاستی وەڵام دایەوە{' '}
                    <span dir="ltr">(+15 XP)</span> — ئێستا ئامادەیت بۆ کەرتی داهاتوو!
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {checkpoints.map((cp, qIdx) => {
                    const chosen = checkpointAnswers[cp.id];
                    const isAnswered = chosen !== undefined;
                    const hintOpen = Boolean(checkpointHints[cp.id]);
                    const diffPill =
                      cp.difficulty === 'ئاسان'
                        ? 'pill-emerald'
                        : cp.difficulty === 'مامناوەند'
                        ? 'pill-blue'
                        : 'pill-rose';

                    return (
                      <div
                        key={cp.id}
                        className="card"
                        style={{
                          background: 'var(--bg-input)',
                          padding: 16,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 8,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className="pill">پرسیاری {qIdx + 1}</span>
                            <span className={`pill ${diffPill}`}>{cp.difficulty}</span>
                          </div>
                          <button
                            className="btn btn-ghost no-print"
                            style={{ padding: '4px 10px', fontSize: 12 }}
                            onClick={() => {
                              playClick(progress.soundEnabled);
                              setCheckpointHints((p) => ({ ...p, [cp.id]: !hintOpen }));
                            }}
                          >
                            <Lightbulb size={13} color="var(--accent-gold)" />
                            <span>{hintOpen ? 'شاردنەوەی ئاماژە' : 'ئاماژەی مامۆستا (Hint)'}</span>
                          </button>
                        </div>

                        <div style={{ fontSize: 14.5, fontWeight: 700 }}>
                          <MathText text={cp.question} />
                        </div>

                        {hintOpen && (
                          <div className="callout callout-gold" style={{ margin: 0, padding: '8px 12px', fontSize: 13 }}>
                            <strong>ئاماژەی مامۆستا: </strong>
                            <MathText text={cp.hint} />
                          </div>
                        )}

                        <div className="grid-2" style={{ gap: 9 }}>
                          {cp.options.map((opt, optIdx) => {
                            let stateClass = '';
                            if (isAnswered) {
                              if (optIdx === cp.correctIndex) stateClass = 'correct';
                              else if (optIdx === chosen) stateClass = 'wrong';
                            }
                            return (
                              <button
                                key={optIdx}
                                disabled={isAnswered}
                                className={`checkpoint-opt ${stateClass}`}
                                onClick={() => handleAnswerCheckpoint(cp.id, optIdx, cp.correctIndex)}
                              >
                                <span
                                  dir="ltr"
                                  style={{
                                    width: 24,
                                    height: 24,
                                    borderRadius: 7,
                                    background: 'var(--surface-chip)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: 12,
                                    fontWeight: 800,
                                    flexShrink: 0,
                                  }}
                                >
                                  {OPTION_LETTERS[optIdx]}
                                </span>
                                <span style={{ flex: 1 }}>
                                  <MathText text={opt} />
                                </span>
                                {isAnswered && optIdx === cp.correctIndex && <Check size={16} />}
                                {isAnswered && optIdx === chosen && optIdx !== cp.correctIndex && (
                                  <X size={16} />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {isAnswered && (
                          <div
                            className={`callout ${
                              chosen === cp.correctIndex ? 'callout-emerald' : 'callout-rose'
                            }`}
                            style={{ margin: 0, padding: '10px 14px', fontSize: 13.5 }}
                          >
                            <strong>
                              {chosen === cp.correctIndex ? 'وەڵامەکەت ڕاستە ✓ — ' : 'وەڵامی ڕاست و شیکاری: '}
                            </strong>
                            <MathText text={cp.explanation} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Contextual Deep-Link Practice Bar */}
            {onNavigate && (
              <div
                className="card no-print"
                style={{
                  background: 'var(--bg-input)',
                  padding: '14px 18px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div>
                  <strong style={{ fontSize: 14 }}>ڕاهێنانی قووڵ لەسەر {chapter.numberLabel}</strong>
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    ڕاستەوخۆ بچۆ ناو فلاش کارتەکان و پرسیارە وزارییەکانی ئەم بەشە بە فلتەری ئامادە
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-secondary"
                    style={{ padding: '7px 13px', fontSize: 13 }}
                    onClick={() => onNavigate('flashcards', chapter.id)}
                  >
                    <Layers size={15} /> فلاش کارتەکانی ئەم بەشە
                  </button>
                  <button
                    className="btn btn-gold"
                    style={{ padding: '7px 13px', fontSize: 13 }}
                    onClick={() => onNavigate('predictions', chapter.id)}
                  >
                    <Sparkles size={15} /> پرسیارە وزارییەکانی ئەم بەشە
                  </button>
                </div>
              </div>
            )}

            {/* Personal Section Notes Pad */}
            <div
              className="section-notes-box"
              style={{
                borderColor: sectionNote.trim() ? 'rgba(56, 189, 248, 0.35)' : undefined,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <PenLine size={17} color="var(--accent)" />
                  <h3 style={{ fontSize: 15 }}>دەفتەری تێبینی تایبەتم بۆ ئەم کەرتە</h3>
                </div>
                <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="notes-saved-indicator">
                    {sectionNote.trim()
                      ? `پاشەکەوتکراو ✓ (${sectionNote.length} پیت)`
                      : 'خۆکارانە ئۆفلاین هەڵدەگیرێت'}
                  </span>
                  {sectionNote.trim() && (
                    <button
                      className="btn btn-ghost"
                      style={{ padding: '4px 9px', fontSize: 12 }}
                      onClick={() => {
                        playClick(progress.soundEnabled);
                        onSaveNote(section.id, '');
                      }}
                      title="سڕینەوەی تێبینی"
                    >
                      <Trash2 size={13} /> سڕینەوە
                    </button>
                  )}
                </div>
              </div>

              <textarea
                className="notes-textarea"
                rows={4}
                value={sectionNote}
                onChange={(e) => onSaveNote(section.id, e.target.value)}
                placeholder={`تێبینییە گرنگەکان، یاساکان، یان تەڵەکانی «${section.title}» لێرە بنووسە... هەموو شتێک خۆکارانە لەسەر کۆمپیوتەرەکەت هەڵدەگیرێت.`}
              />
            </div>

            {/* Feynman Technique Self-Check */}
            <div
              className="card no-print"
              style={{
                background: isFeynman ? 'rgba(52,211,153,0.1)' : 'var(--bg-input)',
                borderColor: isFeynman ? 'rgba(52,211,153,0.45)' : 'var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <strong style={{ fontSize: 14.5 }}>تەکنیکی فاینمان بۆ تێگەیشتنی تەواو:</strong>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  چاوت دابخە و بە ٢ ڕستەی سادە یاساکان و تەڵەکانی «{section.title}» بۆ خۆت شەرح بکەرەوە.
                </p>
              </div>
              <button
                className={`btn ${isFeynman ? 'btn-emerald' : 'btn-ghost'}`}
                onClick={handleToggleFeynmanClick}
              >
                {isFeynman ? (
                  'تێگەیشتووم و دەتوانم شەرحی بکەم ✓'
                ) : (
                  <>
                    دڵنیابوونەوەی فاینمان <span dir="ltr">(+10 XP)</span>
                  </>
                )}
              </button>
            </div>

            {/* Chapter Golden Summary */}
            <div className="card" style={{ background: 'var(--bg-input)' }}>
              <h3 style={{ fontSize: 15.5, marginBottom: 10 }}>
                پۆختەی زێڕینی {chapter.numberLabel}
              </h3>
              <ul style={{ paddingRight: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
                {chapter.summaryPoints.map((pt, i) => (
                  <li key={i}>
                    <MathText text={pt} />
                  </li>
                ))}
              </ul>
            </div>

            {!showAllMode && (
              <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <button className="btn btn-ghost" onClick={() => selectStage(3)}>
                  <ChevronRight size={16} />
                  <span>گەڕانەوە بۆ قۆناغی ٣</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Seamless Prev / Next Section Progression Footer Across All 22 Sections */}
      <div className="section-footer-nav no-print">
        <div>
          {prevItem ? (
            <button
              className="btn btn-secondary"
              onClick={() => jumpToFlatSection(prevItem)}
            >
              <ChevronRight size={16} />
              <span>
                پێشوو: {prevItem.chapterLabel} — {prevItem.section.title}
              </span>
            </button>
          ) : (
            <button
              className="btn btn-ghost"
              onClick={() => onNavigate?.('foundations')}
            >
              <ChevronRight size={16} />
              <span>بنەماکانی بیرکاری (پێش دەستپێکردن)</span>
            </button>
          )}
        </div>

        <span style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 700 }}>
          کەرتی <span dir="ltr">{globalIdx + 1} / {flatSections.length}</span>
        </span>

        <div>
          {nextItem ? (
            <button
              className="btn btn-primary"
              onClick={() => jumpToFlatSection(nextItem)}
            >
              <span>
                داهاتوو: {nextItem.chapterLabel} — {nextItem.section.title}
              </span>
              <ChevronLeft size={16} />
            </button>
          ) : (
            <button
              className="btn btn-gold"
              onClick={() => onNavigate?.('exam')}
            >
              <Award size={16} />
              <span>تەواوبوونی پڕۆگرام! بچۆ بۆ تاقیکردنەوەی وزاری</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
