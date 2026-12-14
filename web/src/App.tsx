import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Home,
  BookOpen,
  Compass,
  Image as ImageIcon,
  PlayCircle,
  Calculator,
  Layers,
  Sparkles,
  Award,
  CalendarDays,
  Scale,
  Search,
  WifiOff,
  PanelRightClose,
  PanelRightOpen,
  Menu,
  LayoutGrid,
  Volume2,
  VolumeX,
  Flame,
  Zap,
  Wrench,
  CloudRain,
  Waves,
  Radio,
  Palette,
  Check,
  X,
  HelpCircle,
  Tv,
} from 'lucide-react';
import { CHAPTERS } from './data/chapters';
import { DIAGRAMS_META } from './data/diagramsMeta';
import { FLASHCARDS } from './data/flashcards';
import { INFOGRAPHICS } from './data/infographics';
import { ALL_QUESTIONS } from './data/questions';
import { SELF_STUDY_GUIDES } from './data/selfStudyGuides';
import { SIMULATIONS } from './components/simulations/SimulationRegistry';
import { DashboardPage } from './pages/DashboardPage';
import { ChaptersPage } from './pages/ChaptersPage';
import { MathFoundationsPage } from './pages/MathFoundationsPage';
import { DiagramsPage } from './pages/DiagramsPage';
import { MotionLabPage } from './pages/MotionLabPage';
import { PhysicsSolverPage } from './pages/PhysicsSolverPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { WizariAndPredictionsPage } from './pages/WizariAndPredictionsPage';
import { ExamSimulatorPage } from './pages/ExamSimulatorPage';
import { StudyPlannerPage } from './pages/StudyPlannerPage';
import { UnitsAndFormulasPage } from './pages/UnitsAndFormulasPage';
import { StudyToolsDrawer } from './components/StudyToolsDrawer';
import { MathText } from './components/MathText';
import {
  DEFAULT_PROGRESS,
  THEME_META_COLORS,
  installNativeDesktopShim,
  loadUserProgress,
  normalizeUserProgress,
  saveUserProgress,
  triggerNativeHaptic,
  updateSM2,
  updateStreak,
} from './utils/storage';
import { playClick, setAmbientSound } from './utils/soundEngine';
import {
  detectSmartTvEnvironment,
  initTvSpatialNavigation,
  saveTvModePreference,
} from './utils/tvNavigation';
import { AmbientMode, ChapterId, ExamHistoryItem, ThemeId, UserProgress } from './types';

// Install native iOS/Android -> fizyaDesktop adapter immediately on mobile WebView containers
installNativeDesktopShim();

type TabKey =
  | 'dashboard'
  | 'chapters'
  | 'foundations'
  | 'units'
  | 'diagrams'
  | 'motion'
  | 'solver'
  | 'flashcards'
  | 'predictions'
  | 'exam'
  | 'planner';

const THEME_OPTIONS: {
  id: ThemeId;
  label: string;
  subtitle: string;
  bg: string;
  sidebar: string;
  card: string;
  accent: string;
}[] = [
  {
    id: 'glass-dark',
    label: 'شووشەیی تاریک',
    subtitle: 'Glass Dark',
    bg: '#080c17',
    sidebar: '#0d1424',
    card: '#131d33',
    accent: '#38bdf8',
  },
  {
    id: 'academic-paper',
    label: 'کاغەزی ئەکادیمی',
    subtitle: 'Academic Paper',
    bg: '#f7f6f2',
    sidebar: '#efede7',
    card: '#ffffff',
    accent: '#0369a1',
  },
  {
    id: 'blueprint-chalk',
    label: 'نەخشەی نیۆن',
    subtitle: 'Neon Blueprint',
    bg: '#051629',
    sidebar: '#07203a',
    card: '#0b2b4a',
    accent: '#22d3ee',
  },
  {
    id: 'gamified-vivid',
    label: 'ڕەنگاوڕەنگ',
    subtitle: 'Gamified Vivid',
    bg: '#10122b',
    sidebar: '#171a3d',
    card: '#212554',
    accent: '#10b981',
  },
];

const AMBIENT_OPTIONS: { id: AmbientMode; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'off', label: 'کوژاوە', desc: 'بێ دەنگی پاشبنەما', icon: <VolumeX size={15} /> },
  { id: 'rain', label: 'بارانی هێمن', desc: 'دەنگی باران بۆ تەرکیز', icon: <CloudRain size={15} /> },
  { id: 'brown', label: 'دەنگی قووڵ (Brown)', desc: 'بۆ کەمکردنەوەی ژاوەژاو', icon: <Waves size={15} /> },
  { id: 'alpha', label: 'شەپۆلی ئەلفا (Alpha)', desc: 'فریکوێنسی هێمنکەرەوە', icon: <Radio size={15} /> },
];

const PAGE_LABELS: Record<TabKey, string> = {
  dashboard: 'سەرەکی و گەشتی خوێندن',
  chapters: 'وانەکان و مامۆستای زیرەک',
  foundations: 'بنەماکانی بیرکاری و یەکەکان',
  units: 'یاسا و یەکە هاوتاکان',
  diagrams: 'وێنە HDەکانی کتێب',
  motion: 'مۆشنگرافی و ئینفۆگرافیک',
  solver: 'شیکارکەری یاساکان',
  flashcards: 'فلاش کارت و خێرایی',
  predictions: 'وزاری و پێشبینی ٢٠٢٦–٢٠٢٧',
  exam: 'تاقیکردنەوەی وزاری',
  planner: 'پلاندانەری وزاری',
};

interface NavItemDef {
  key: TabKey;
  label: string;
  icon: React.ReactNode;
  count?: string;
}

interface NavGroupDef {
  title: string;
  items: NavItemDef[];
}

function syncThemeToHost(theme: ThemeId, fontScale: number): void {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.style.setProperty('--font-scale', String(fontScale));
  window.fizyaAndroid?.setTheme?.(theme);
  window.fizyaIOS?.setTheme?.(theme);
  window.fizyaTV?.setTheme?.(theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', THEME_META_COLORS[theme] || '#080c17');
  }
  const appleStatusMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (appleStatusMeta) {
    appleStatusMeta.setAttribute(
      'content',
      theme === 'academic-paper' ? 'default' : 'black-translucent'
    );
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [selectedChapter, setSelectedChapter] = useState<ChapterId>(1);
  const [selectedSectionId, setSelectedSectionId] = useState<string | undefined>(undefined);
  const [filterChapter, setFilterChapter] = useState<ChapterId | 'all'>('all');
  const [progress, setProgress] = useState<UserProgress>(DEFAULT_PROGRESS);
  const [searchQuery, setSearchQuery] = useState('');
  const [toolsOpen, setToolsOpen] = useState(false);
  const [audioPopoverOpen, setAudioPopoverOpen] = useState(false);
  const [settingsPopoverOpen, setSettingsPopoverOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [androidToast, setAndroidToast] = useState('');
  const [tvMode, setTvMode] = useState<boolean>(() => detectSmartTvEnvironment());
  const soundEnabledRef = useRef<boolean>(true);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
  const audioPopoverRef = useRef<HTMLDivElement | null>(null);
  const settingsPopoverRef = useRef<HTMLDivElement | null>(null);
  const contentAreaRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    installNativeDesktopShim();
    loadUserProgress().then((loaded) => {
      const streakPatch = updateStreak(loaded);
      const next: UserProgress = { ...loaded, ...streakPatch };
      setProgress(next);
      syncThemeToHost(next.theme, next.fontScale);
      if (next.lastStudyDate !== loaded.lastStudyDate || next.streakDays !== loaded.streakDays) {
        saveUserProgress(next);
      }
    });
  }, []);

  // Register Offline-First Service Worker ONLY on real HTTPS web hosts (e.g. GitHub Pages Safari PWA).
  // Strictly skipped in Electron (file://), Android (appassets.local), and Native iOS (fizya12://app).
  useEffect(() => {
    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      window.location.protocol === 'https:' &&
      window.location.hostname !== 'appassets.local'
    ) {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
        // Safe no-op if SW registration is unavailable in private browsing
      });
    }
  }, []);

  useEffect(() => {
    syncThemeToHost(progress.theme, progress.fontScale);
    soundEnabledRef.current = progress.soundEnabled;
  }, [progress.theme, progress.fontScale, progress.soundEnabled]);

  // Sync Smart TV 10-foot Leanback mode & mount D-Pad spatial navigation engine
  useEffect(() => {
    document.documentElement.setAttribute('data-tv-mode', tvMode ? 'true' : 'false');
    if (!tvMode) return;

    const cleanup = initTvSpatialNavigation({
      onBack: () => (window.__fizyaHandleBack ? window.__fizyaHandleBack() : false),
      onCycleTheme: () => {
        const order: ThemeId[] = [
          'glass-dark',
          'academic-paper',
          'blueprint-chalk',
          'gamified-vivid',
        ];
        commitProgress((p) => {
          const nextIdx = (order.indexOf(p.theme) + 1) % order.length;
          const nextTheme = order[nextIdx];
          setAndroidToast(`ڕووکار گۆڕدرا بۆ: ${THEME_OPTIONS[nextIdx].label}`);
          window.setTimeout(() => setAndroidToast(''), 2200);
          return { ...p, theme: nextTheme };
        });
      },
      onToggleTools: () => setToolsOpen((o) => !o),
      getSoundEnabled: () => soundEnabledRef.current,
    });
    return cleanup;
  }, [tvMode]);

  useEffect(() => {
    setAmbientSound(progress.ambientMode, progress.ambientVolume);
  }, [progress.ambientMode, progress.ambientVolume]);

  useEffect(() => {
    return () => {
      setAmbientSound('off', 0);
    };
  }, []);

  // Auto-focus mobile search input when opened
  useEffect(() => {
    if (mobileSearchOpen) {
      window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
    }
  }, [mobileSearchOpen]);

  // Native Android Hardware Back Button handler
  useEffect(() => {
    window.__fizyaHandleBack = (): boolean => {
      if (settingsPopoverOpen) {
        setSettingsPopoverOpen(false);
        return true;
      }
      if (audioPopoverOpen) {
        setAudioPopoverOpen(false);
        return true;
      }
      if (toolsOpen) {
        setToolsOpen(false);
        return true;
      }
      if (mobileSearchOpen) {
        setMobileSearchOpen(false);
        setSearchQuery('');
        return true;
      }
      if (mobileNavOpen) {
        setMobileNavOpen(false);
        return true;
      }
      if (searchQuery) {
        setSearchQuery('');
        return true;
      }
      if (activeTab !== 'dashboard') {
        setActiveTab('dashboard');
        contentAreaRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      }
      return false;
    };
    return () => {
      delete window.__fizyaHandleBack;
    };
  }, [
    settingsPopoverOpen,
    audioPopoverOpen,
    toolsOpen,
    mobileSearchOpen,
    mobileNavOpen,
    searchQuery,
    activeTab,
  ]);

  // Native Android (ACTION_OPEN_DOCUMENT) & Native iOS (Apple Files) backup restore hooks
  useEffect(() => {
    const handleNativeBackupImported = (jsonStr: string) => {
      try {
        const parsed = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
        if (!parsed || typeof parsed !== 'object') return;
        const normalized = normalizeUserProgress(parsed);
        setProgress(normalized);
        syncThemeToHost(normalized.theme, normalized.fontScale);
        saveUserProgress(normalized);
        triggerNativeHaptic('success');
        setAndroidToast('پێشکەوتن و تێبینییەکانت بە سەرکەوتوویی گەڕێنرانەوە ✓');
        window.setTimeout(() => setAndroidToast(''), 3600);
      } catch {
        triggerNativeHaptic('error');
        setAndroidToast('فایلەکە دروست نەبوو — تکایە فایلی پاشەکەوتی فیزیای ١٢ هەڵبژێرە.');
        window.setTimeout(() => setAndroidToast(''), 3600);
      }
    };
    window.__fizyaOnAndroidBackupImported = handleNativeBackupImported;
    window.__fizyaOnIOSBackupImported = handleNativeBackupImported;
    return () => {
      delete window.__fizyaOnAndroidBackupImported;
      delete window.__fizyaOnIOSBackupImported;
    };
  }, []);

  // Keyboard shortcuts: Ctrl+K (focus search), Ctrl+T (toggle StudyToolsDrawer), Escape (close overlays)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (window.innerWidth <= 900) {
          setMobileSearchOpen(true);
        } else {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setToolsOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        if (settingsPopoverOpen) {
          setSettingsPopoverOpen(false);
        } else if (audioPopoverOpen) {
          setAudioPopoverOpen(false);
        } else if (toolsOpen) {
          setToolsOpen(false);
        } else if (mobileNavOpen) {
          setMobileNavOpen(false);
        } else if (mobileSearchOpen) {
          setMobileSearchOpen(false);
          setSearchQuery('');
        } else if (searchQuery) {
          setSearchQuery('');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [audioPopoverOpen, settingsPopoverOpen, toolsOpen, mobileNavOpen, mobileSearchOpen, searchQuery]);

  // Close popovers on outside click
  useEffect(() => {
    if (!audioPopoverOpen && !settingsPopoverOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (audioPopoverOpen && audioPopoverRef.current && !audioPopoverRef.current.contains(target)) {
        setAudioPopoverOpen(false);
      }
      if (
        settingsPopoverOpen &&
        settingsPopoverRef.current &&
        !settingsPopoverRef.current.contains(target)
      ) {
        setSettingsPopoverOpen(false);
      }
    };
    window.addEventListener('mousedown', onMouseDown);
    return () => window.removeEventListener('mousedown', onMouseDown);
  }, [audioPopoverOpen, settingsPopoverOpen]);

  const commitProgress = (updater: (prev: UserProgress) => UserProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      syncThemeToHost(next.theme, next.fontScale);
      saveUserProgress(next);
      return next;
    });
  };

  const handleEarnXp = (amount: number) => {
    if (!amount || amount <= 0) return;
    commitProgress((p) => ({
      ...p,
      ...updateStreak(p),
      xp: (p.xp || 0) + amount,
    }));
  };

  const handleSelectTheme = (theme: ThemeId) => {
    playClick(progress.soundEnabled);
    triggerNativeHaptic('light');
    commitProgress((p) => ({ ...p, theme }));
  };

  const handleAdjustFont = (delta: number) => {
    playClick(progress.soundEnabled);
    commitProgress((p) => {
      const nextScale = Number(
        Math.min(1.3, Math.max(0.85, (p.fontScale || 1) + delta)).toFixed(2)
      );
      return { ...p, fontScale: nextScale };
    });
  };

  const handleResetFont = () => {
    playClick(progress.soundEnabled);
    commitProgress((p) => ({ ...p, fontScale: 1 }));
  };

  const toggleSidebar = () => {
    playClick(progress.soundEnabled);
    commitProgress((p) => ({ ...p, sidebarCollapsed: !p.sidebarCollapsed }));
  };

  const handleNavigate = (tab: string, chapterId?: ChapterId, sectionId?: string) => {
    playClick(progress.soundEnabled);
    triggerNativeHaptic('light');
    const nextTab = tab as TabKey;
    setActiveTab(nextTab);
    if (nextTab === 'chapters') {
      if (chapterId) setSelectedChapter(chapterId);
      setSelectedSectionId(sectionId);
    } else if (nextTab === 'flashcards' || nextTab === 'predictions') {
      setFilterChapter(chapterId ?? 'all');
    } else if (chapterId) {
      setSelectedChapter(chapterId);
    }
    setSearchQuery('');
    setSettingsPopoverOpen(false);
    setAudioPopoverOpen(false);
    setMobileNavOpen(false);
    setMobileSearchOpen(false);
    contentAreaRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Build quick lookup from sectionId -> { chId, chapterLabel, sectionTitle }
  const sectionMetaMap = useMemo(() => {
    const map: Record<string, { chId: ChapterId; chapterLabel: string; sectionTitle: string }> = {};
    CHAPTERS.forEach((ch) => {
      ch.sections.forEach((s) => {
        map[s.id] = { chId: ch.id, chapterLabel: ch.numberLabel, sectionTitle: s.title };
      });
    });
    return map;
  }, []);

  // Spotlight Instant Offline Search across Sections, Self-Study Guides (QA + Keywords), Diagrams, and Questions
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return null;

    const matchedSections = CHAPTERS.flatMap((ch) =>
      ch.sections
        .filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.goldenIntuition.toLowerCase().includes(q) ||
            s.formulas.some((f) => f.name.toLowerCase().includes(q))
        )
        .map((s) => ({ chId: ch.id, sectionId: s.id, title: s.title, sub: ch.numberLabel }))
    ).slice(0, 6);

    const matchedGuides = Object.values(SELF_STUDY_GUIDES)
      .flatMap((guide) => {
        const meta = sectionMetaMap[guide.sectionId];
        if (!meta) return [];
        const items: {
          key: string;
          kind: 'پرسیاری تێگەیشتن' | 'کلیلە وشە';
          title: string;
          snippet: string;
          chId: ChapterId;
          sectionId: string;
          sectionLabel: string;
        }[] = [];

        guide.whyAndHowQA.forEach((qa, idx) => {
          if (qa.question.toLowerCase().includes(q) || qa.answer.toLowerCase().includes(q)) {
            items.push({
              key: `qa-${guide.sectionId}-${idx}`,
              kind: 'پرسیاری تێگەیشتن',
              title: qa.question,
              snippet: qa.answer,
              chId: meta.chId,
              sectionId: guide.sectionId,
              sectionLabel: `${meta.chapterLabel} • ${meta.sectionTitle}`,
            });
          }
        });

        guide.keywordDecoder.forEach((kw, idx) => {
          if (
            kw.phrase.toLowerCase().includes(q) ||
            kw.tip.toLowerCase().includes(q) ||
            kw.meaning.toLowerCase().includes(q)
          ) {
            items.push({
              key: `kw-${guide.sectionId}-${idx}`,
              kind: 'کلیلە وشە',
              title: kw.phrase,
              snippet: `${kw.meaning} — ${kw.tip}`,
              chId: meta.chId,
              sectionId: guide.sectionId,
              sectionLabel: `${meta.chapterLabel} • ${meta.sectionTitle}`,
            });
          }
        });

        return items;
      })
      .slice(0, 6);

    const matchedDiagrams = DIAGRAMS_META.filter(
      (d) => d.title.toLowerCase().includes(q) || d.wizariFocus.toLowerCase().includes(q)
    ).slice(0, 5);

    const matchedQuestions = ALL_QUESTIONS.filter((item) =>
      item.question.toLowerCase().includes(q)
    ).slice(0, 6);

    return { matchedSections, matchedGuides, matchedDiagrams, matchedQuestions };
  }, [searchQuery, sectionMetaMap]);

  const totalSectionsCount = useMemo(
    () => CHAPTERS.reduce((sum, ch) => sum + ch.sections.length, 0),
    []
  );

  const navGroups: NavGroupDef[] = useMemo(
    () => [
      {
        title: 'فێربوون لە سفرەوە',
        items: [
          { key: 'dashboard', label: 'سەرەکی و گەشتی خوێندن', icon: <Home size={17} /> },
          {
            key: 'chapters',
            label: 'وانەکان و مامۆستای زیرەک',
            icon: <BookOpen size={17} />,
            count: String(totalSectionsCount),
          },
          {
            key: 'foundations',
            label: 'بنەماکانی بیرکاری و یەکەکان',
            icon: <Compass size={17} />,
            count: 'سفر←١٠٠',
          },
          { key: 'units', label: 'یاسا و یەکە هاوتاکان', icon: <Scale size={17} /> },
        ],
      },
      {
        title: 'تاقیگە و بینین',
        items: [
          {
            key: 'diagrams',
            label: 'وێنە HDەکانی کتێب',
            icon: <ImageIcon size={17} />,
            count: String(DIAGRAMS_META.length),
          },
          {
            key: 'motion',
            label: 'مۆشنگرافی و ئینفۆگرافیک',
            icon: <PlayCircle size={17} />,
            count: `${SIMULATIONS.length}+${INFOGRAPHICS.length}`,
          },
          {
            key: 'solver',
            label: 'شیکارکەری یاساکان',
            icon: <Calculator size={17} />,
            count: '18',
          },
        ],
      },
      {
        title: 'ڕاهێنان و وزاری',
        items: [
          {
            key: 'flashcards',
            label: 'فلاش کارت و خێرایی',
            icon: <Layers size={17} />,
            count: String(FLASHCARDS.length),
          },
          {
            key: 'predictions',
            label: 'وزاری و پێشبینی',
            icon: <Sparkles size={17} />,
            count: String(ALL_QUESTIONS.length),
          },
          {
            key: 'exam',
            label: 'تاقیکردنەوەی وزاری',
            icon: <Award size={17} />,
            count: '٤ شێواز',
          },
          { key: 'planner', label: 'پلاندانەری وزاری', icon: <CalendarDays size={17} /> },
        ],
      },
    ],
    [totalSectionsCount]
  );

  const collapsed = Boolean(progress.sidebarCollapsed);
  const isOtherTabActive =
    !['dashboard', 'chapters', 'flashcards', 'predictions'].includes(activeTab);

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Mobile Slide-Over Backdrop */}
      {mobileNavOpen && (
        <div
          className="mobile-backdrop no-print"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Grouped Executive Sidebar (Fixed Slide-Over RTL Drawer on Mobile <= 900px) */}
      <aside
        className={`sidebar no-print ${collapsed ? 'collapsed' : ''} ${
          mobileNavOpen ? 'mobile-open' : ''
        }`}
      >
        <div className="brand-box">
          <div className="brand-icon">
            <Atom size={22} />
          </div>
          <div className="brand-text" style={{ minWidth: 0, flex: 1 }}>
            <div className="brand-title">فیزیای پۆلی ١٢</div>
            <div className="brand-sub">زانستی • پڕۆگرامی ٢٠٢٦–٢٠٢٧</div>
          </div>
          <button
            className="header-icon-btn mobile-menu-btn"
            style={{ width: 32, height: 32 }}
            onClick={() => setMobileNavOpen(false)}
            aria-label="داخستنی مینۆ"
          >
            <X size={16} />
          </button>
        </div>

        <div className="offline-pill">
          <WifiOff size={12} /> ١٠٠٪ ئۆفلاین • خۆفێرکردنی تەواو
        </div>

        <nav style={{ flex: 1 }}>
          {navGroups.map((group) => (
            <div key={group.title}>
              <div className="nav-group-label">{group.title}</div>
              {group.items.map((item) => (
                <button
                  key={item.key}
                  className={`nav-item ${activeTab === item.key ? 'active' : ''}`}
                  onClick={() => handleNavigate(item.key)}
                  title={item.label}
                  aria-label={item.label}
                >
                  <span className="nav-icon" style={{ display: 'inline-flex', flexShrink: 0 }}>
                    {item.icon}
                  </span>
                  <span className="nav-label">{item.label}</span>
                  {item.count && <span className="nav-count">{item.count}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer-note">
          بەشەکانی ٨، ٩ و ١٠ تەرک کراون — هەموو وزەت بۆ بەشەکانی ١ تا ٧ە.
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-area">
        {/* Decluttered Executive Topbar */}
        <header className="topbar no-print">
          {/* Right (RTL Start): Mobile Menu OR Desktop Collapse + Clean Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <button
              className="header-icon-btn desktop-collapse-btn"
              onClick={toggleSidebar}
              title={collapsed ? 'کردنەوەی لیستەی لاوەکی' : 'بچووککردنەوەی لیستەی لاوەکی'}
              aria-label="گۆڕینی قەبارەی لیستەی لاوەکی"
            >
              {collapsed ? <PanelRightOpen size={17} /> : <PanelRightClose size={17} />}
            </button>

            <button
              className="header-icon-btn mobile-menu-btn"
              onClick={() => {
                playClick(progress.soundEnabled);
                setSettingsPopoverOpen(false);
                setAudioPopoverOpen(false);
                setMobileNavOpen(true);
              }}
              aria-label="کردنەوەی لیستەی بەشەکان"
              title="مینۆی بەشەکان"
            >
              <Menu size={18} />
            </button>

            <div
              className="topbar-breadcrumb"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                fontSize: 13.5,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              <span className="btn-label-desktop" style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                فیزیای ١٢
              </span>
              <span className="btn-label-desktop" style={{ color: 'var(--text-muted)', opacity: 0.45 }}>
                /
              </span>
              <span
                style={{
                  color: 'var(--text-primary)',
                  fontWeight: 700,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {PAGE_LABELS[activeTab]}
              </span>
            </div>
          </div>

          {/* Center: Desktop Spotlight Command Bar (Ctrl+K) */}
          <div className="search-box" style={{ width: 'auto', flex: '0 1 295px', minWidth: 210 }}>
            <Search size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="گەڕانی زیرەک (کەرت، پرسیار، بۆچی، کلیلە وشە، وێنە...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery ? (
              <button
                style={{ fontSize: 12, color: 'var(--text-muted)', padding: '0 4px' }}
                onClick={() => setSearchQuery('')}
                title="پاککردنەوە"
                aria-label="پاککردنەوەی گەڕان"
              >
                ✕
              </button>
            ) : (
              <kbd
                dir="ltr"
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                  color: 'var(--text-muted)',
                  background: 'var(--surface-chip)',
                  border: '1px solid var(--border)',
                  padding: '1px 6px',
                  borderRadius: 6,
                  flexShrink: 0,
                }}
              >
                Ctrl+K
              </kbd>
            )}
          </div>

          {/* Left (RTL End): Mobile Search + Docked Study Tools + XP/Streak + Audio + Appearance Settings */}
          <div className="topbar-controls">
            {/* Compact Mobile Search Toggle Button (only <= 900px) */}
            <button
              className={`header-icon-btn mobile-menu-btn ${mobileSearchOpen ? 'active' : ''}`}
              onClick={() => {
                playClick(progress.soundEnabled);
                setSettingsPopoverOpen(false);
                setAudioPopoverOpen(false);
                setMobileSearchOpen((o) => !o);
              }}
              aria-label="گەڕانی ئۆفلاین"
              title="گەڕانی خێرا"
            >
              <Search size={16} />
            </button>

            {/* Docked Study Tools Button */}
            <button
              className={`header-tools-btn ${toolsOpen ? 'active' : ''}`}
              onClick={() => {
                playClick(progress.soundEnabled);
                setToolsOpen((o) => !o);
              }}
              title="ژمێرەری زانستی و تەختەی شیکارکردن (Ctrl+T)"
              aria-label="کردنەوەی ئامرازەکانی خوێندن"
            >
              <Wrench size={15} />
              <span className="btn-label-desktop">ئامرازەکان</span>
              <kbd
                dir="ltr"
                className="btn-label-desktop"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                  color: 'var(--text-muted)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  padding: '1px 5px',
                  borderRadius: 5,
                }}
              >
                Ctrl+T
              </kbd>
            </button>

            {/* Compact XP & Streak Chip (BiDi-isolated) */}
            <button
              onClick={() => handleNavigate('dashboard')}
              title="خاڵی XP و ڕۆژانی بەردەوامی"
              className="xp-pill header-xp-streak"
              style={{ height: 34 }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  color: 'var(--accent-orange)',
                }}
              >
                <Flame size={13} />
                <span dir="ltr">{progress.streakDays || 1}</span>
              </span>
              <span style={{ opacity: 0.35 }}>•</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Zap size={13} />
                <span dir="ltr">{progress.xp || 0} XP</span>
              </span>
            </button>

            {/* Clean Audio Focus Icon Button + Popover */}
            <div ref={audioPopoverRef} style={{ position: 'relative' }}>
              <button
                className={`header-icon-btn ${audioPopoverOpen ? 'active' : ''}`}
                style={{
                  position: 'relative',
                  borderColor:
                    progress.ambientMode !== 'off' ? 'rgba(52, 211, 153, 0.55)' : undefined,
                }}
                onClick={() => {
                  setSettingsPopoverOpen(false);
                  setAudioPopoverOpen((o) => !o);
                }}
                title="دەنگەکان و دەنگی تەرکیز (ئۆفلاین)"
                aria-label="ڕێکخستنی دەنگ و دەنگی تەرکیز"
              >
                {progress.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                {progress.ambientMode !== 'off' && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 5,
                      left: 5,
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: '#34d399',
                      boxShadow: '0 0 8px #34d399',
                    }}
                  />
                )}
              </button>

              {audioPopoverOpen && (
                <div className="audio-popover">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 13.5 }}>دەنگی تەرکیزی خوێندن</strong>
                    <button
                      onClick={() => setAudioPopoverOpen(false)}
                      style={{ color: 'var(--text-muted)', padding: 2 }}
                      aria-label="داخستن"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <div>
                    <div className="settings-section-title">دەنگی پاشبنەمای ئۆفلاین (Web Audio)</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {AMBIENT_OPTIONS.map((opt) => {
                        const active = progress.ambientMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            className={`nav-item ${active ? 'active' : ''}`}
                            style={{ padding: '7px 10px', marginBottom: 0, fontSize: 12.5 }}
                            onClick={() => {
                              playClick(progress.soundEnabled);
                              commitProgress((p) => ({ ...p, ambientMode: opt.id }));
                            }}
                          >
                            {opt.icon}
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                              <span style={{ fontWeight: 700 }}>{opt.label}</span>
                              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{opt.desc}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        color: 'var(--text-secondary)',
                        marginBottom: 4,
                      }}
                    >
                      <span>ئاستی دەنگی تەرکیز</span>
                      <span dir="ltr" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        {Math.round((progress.ambientVolume ?? 0.25) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={progress.ambientVolume ?? 0.25}
                      onChange={(e) => {
                        const vol = parseFloat(e.target.value);
                        commitProgress((p) => ({ ...p, ambientVolume: vol }));
                      }}
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Appearance & Settings Popover Button */}
            <div ref={settingsPopoverRef} style={{ position: 'relative' }}>
              <button
                className={`header-icon-btn ${settingsPopoverOpen ? 'active' : ''}`}
                style={{ width: 'auto', padding: '0 10px', gap: 6, fontSize: 13, fontWeight: 700 }}
                onClick={() => {
                  setAudioPopoverOpen(false);
                  setSettingsPopoverOpen((o) => !o);
                }}
                title="ڕووکار، قەبارەی نووسین و دەنگەکان"
                aria-label="ڕێکخستنەکانی ڕووکار"
                data-settings-trigger="true"
              >
                <Palette size={15} />
                <span className="btn-label-desktop">ڕووکار</span>
              </button>

              {settingsPopoverOpen && (
                <div className="settings-popover" role="dialog" aria-label="ڕێکخستنەکانی ڕووکار">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 13.5 }}>ڕووکار و ڕێکخستنەکان</strong>
                    <button
                      onClick={() => setSettingsPopoverOpen(false)}
                      style={{ color: 'var(--text-muted)', padding: 2 }}
                      aria-label="داخستن"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  {/* 2x2 Theme Preview Grid */}
                  <div>
                    <div className="settings-section-title">شێوازی ڕووکار (٤ ثیمی پیشەیی)</div>
                    <div className="theme-preview-grid">
                      {THEME_OPTIONS.map((t) => {
                        const isActive = progress.theme === t.id;
                        return (
                          <button
                            key={t.id}
                            data-theme-btn={t.id}
                            className={`theme-preview-card ${isActive ? 'active' : ''}`}
                            onClick={() => handleSelectTheme(t.id)}
                          >
                            {isActive && (
                              <span className="theme-preview-check" aria-hidden="true">
                                <Check size={11} strokeWidth={3} />
                              </span>
                            )}
                            <div className="theme-preview-swatch" style={{ background: t.bg }}>
                              <div
                                style={{
                                  width: '28%',
                                  height: '100%',
                                  borderRadius: 4,
                                  background: t.sidebar,
                                  border: `1px solid ${t.accent}33`,
                                }}
                              />
                              <div
                                style={{
                                  flex: 1,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 4,
                                }}
                              >
                                <div
                                  style={{
                                    height: 8,
                                    width: '65%',
                                    borderRadius: 3,
                                    background: t.accent,
                                  }}
                                />
                                <div
                                  style={{
                                    flex: 1,
                                    borderRadius: 4,
                                    background: t.card,
                                    border: `1px solid ${t.accent}28`,
                                  }}
                                />
                              </div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                                {t.label}
                              </span>
                              <span
                                dir="ltr"
                                style={{ fontSize: 10.5, color: 'var(--text-muted)', textAlign: 'right' }}
                              >
                                {t.subtitle}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Segmented Font-Scale Control (dir="ltr" on A- / % / A+) */}
                  <div>
                    <div className="settings-section-title">قەبارەی نووسین و خوێندنەوە</div>
                    <div className="font-scale-segmented" role="group" aria-label="قەبارەی فۆنت">
                      <button
                        dir="ltr"
                        onClick={() => handleAdjustFont(-0.05)}
                        disabled={(progress.fontScale || 1) <= 0.85}
                        title="بچووککردنەوەی نووسین"
                      >
                        A-
                      </button>
                      <button
                        dir="ltr"
                        className="active"
                        onClick={handleResetFont}
                        title="گەڕاندنەوەی قەبارەی ئاسایی"
                      >
                        {Math.round((progress.fontScale || 1) * 100)}%
                      </button>
                      <button
                        dir="ltr"
                        onClick={() => handleAdjustFont(0.05)}
                        disabled={(progress.fontScale || 1) >= 1.3}
                        title="گەورەکردنەوەی نووسین"
                      >
                        A+
                      </button>
                    </div>
                  </div>

                  {/* Sound Effects Toggle Row */}
                  <div className="sound-toggle-row">
                    <span style={{ fontSize: 13, fontWeight: 600 }}>دەنگی کارلێکی (کلیک و وەڵام)</span>
                    <button
                      className={`btn ${progress.soundEnabled ? 'btn-emerald' : 'btn-ghost'}`}
                      style={{ padding: '4px 11px', fontSize: 12 }}
                      onClick={() => {
                        const nextVal = !progress.soundEnabled;
                        if (nextVal) playClick(true);
                        commitProgress((p) => ({ ...p, soundEnabled: nextVal }));
                      }}
                    >
                      {progress.soundEnabled ? 'چالاک ✓' : 'بێدەنگ'}
                    </button>
                  </div>

                  {/* Smart TV / Smartboard 10-Foot Leanback Mode Toggle */}
                  <div className="sound-toggle-row">
                    <span style={{ fontSize: 13, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Tv size={14} color="var(--accent)" /> دۆخی تەلەفزیۆن (TV)
                    </span>
                    <button
                      className={`btn ${tvMode ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ padding: '4px 11px', fontSize: 12 }}
                      onClick={() => {
                        const nextVal = !tvMode;
                        playClick(progress.soundEnabled);
                        setTvMode(nextVal);
                        saveTvModePreference(nextVal);
                      }}
                    >
                      {tvMode ? 'چالاک ✓' : 'کوژاوە'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Expandable Mobile Offline Search Bar */}
        {mobileSearchOpen && (
          <div className="mobile-search-bar no-print">
            <div className="search-box">
              <Search size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
              <input
                ref={mobileSearchInputRef}
                type="text"
                placeholder="گەڕانی خێرای ئۆفلاین (کەرت، یاسا، پرسیار، وێنە...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  style={{ fontSize: 12, color: 'var(--text-muted)', padding: '0 4px' }}
                  onClick={() => setSearchQuery('')}
                  aria-label="پاککردنەوەی گەڕان"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              className="header-icon-btn"
              onClick={() => {
                setMobileSearchOpen(false);
                setSearchQuery('');
              }}
              aria-label="داخستنی گەڕان"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Android Backup Restore Status Banner */}
        {androidToast && (
          <div
            className="no-print"
            style={{
              padding: '8px 16px',
              background: 'rgba(16, 185, 129, 0.14)',
              borderBottom: '1px solid rgba(16, 185, 129, 0.35)',
              color: 'var(--accent-emerald)',
              fontSize: 13,
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            {androidToast}
          </div>
        )}

        {/* Generous Centered Page Container */}
        <main ref={contentAreaRef} className="content-area">
          <div className="page-container">
            {searchResults ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ fontSize: 19 }}>ئەنجامی گەڕان بۆ «{searchQuery}»</h2>
                  <button
                    className="btn btn-ghost"
                    onClick={() => {
                      setSearchQuery('');
                      setMobileSearchOpen(false);
                    }}
                  >
                    گەڕانەوە
                  </button>
                </div>

                {searchResults.matchedSections.length === 0 &&
                  searchResults.matchedGuides.length === 0 &&
                  searchResults.matchedDiagrams.length === 0 &&
                  searchResults.matchedQuestions.length === 0 && (
                    <div className="card" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                      هیچ ئەنجامێک بۆ «{searchQuery}» نەدۆزرایەوە. وشەیەکی تر تاقی بکەرەوە (بەشەکانی ١ تا ٧).
                    </div>
                  )}

                {searchResults.matchedSections.length > 0 && (
                  <div className="card">
                    <h3 style={{ fontSize: 15, marginBottom: 10, color: 'var(--accent)' }}>
                      کەرتە پەیوەندیدارەکان
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {searchResults.matchedSections.map((s) => (
                        <button
                          key={s.sectionId}
                          className="btn btn-secondary"
                          onClick={() => handleNavigate('chapters', s.chId, s.sectionId)}
                        >
                          {s.sub}: {s.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.matchedGuides.length > 0 && (
                  <div className="card">
                    <h3
                      style={{
                        fontSize: 15,
                        marginBottom: 10,
                        color: 'var(--accent-2)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                      }}
                    >
                      <HelpCircle size={16} /> ڕێبەری خۆفێرکردن (پرسیاری تێگەیشتن و کلیلە وشەکان)
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {searchResults.matchedGuides.map((g) => (
                        <button
                          key={g.key}
                          className="card card-interactive"
                          style={{
                            background: 'var(--bg-input)',
                            padding: 12,
                            textAlign: 'right',
                            width: '100%',
                          }}
                          onClick={() => handleNavigate('chapters', g.chId, g.sectionId)}
                        >
                          <div
                            style={{
                              display: 'flex',
                              gap: 8,
                              alignItems: 'center',
                              marginBottom: 5,
                              flexWrap: 'wrap',
                            }}
                          >
                            <span className="pill pill-purple">{g.kind}</span>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{g.sectionLabel}</span>
                          </div>
                          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>
                            <MathText text={g.title} />
                          </div>
                          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                            <MathText text={g.snippet} />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.matchedDiagrams.length > 0 && (
                  <div className="card">
                    <h3 style={{ fontSize: 15, marginBottom: 10, color: 'var(--accent-gold)' }}>
                      وێنە پەیوەندیدارەکان
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {searchResults.matchedDiagrams.map((d) => (
                        <button
                          key={d.id}
                          className="nav-item"
                          style={{ background: 'var(--bg-input)' }}
                          onClick={() => handleNavigate('diagrams')}
                        >
                          <span className="pill pill-blue">{d.figureNumber}</span>
                          <MathText text={d.title} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {searchResults.matchedQuestions.length > 0 && (
                  <div className="card">
                    <h3 style={{ fontSize: 15, marginBottom: 10, color: 'var(--accent-emerald)' }}>
                      پرسیارە وزاری و پێشبینیکراوەکان
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {searchResults.matchedQuestions.map((q) => (
                        <button
                          key={q.id}
                          className="card card-interactive"
                          style={{
                            background: 'var(--bg-input)',
                            padding: 12,
                            textAlign: 'right',
                            width: '100%',
                          }}
                          onClick={() => handleNavigate('predictions', q.chapterId)}
                        >
                          <span className="pill pill-gold" style={{ marginBottom: 4 }}>
                            {q.yearTag}
                          </span>
                          <div style={{ fontSize: 14 }}>
                            <MathText text={q.question} />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                {activeTab === 'dashboard' && (
                  <DashboardPage
                    progress={progress}
                    onNavigate={handleNavigate}
                    onImportProgress={(data) =>
                      commitProgress(() => normalizeUserProgress(data))
                    }
                    onEarnXp={handleEarnXp}
                    onAddStudyMinutes={(mins) =>
                      commitProgress((p) => ({
                        ...p,
                        ...updateStreak(p),
                        studyMinutes: (p.studyMinutes || 0) + mins,
                      }))
                    }
                  />
                )}
                {activeTab === 'chapters' && (
                  <ChaptersPage
                    selectedChapter={selectedChapter}
                    onSelectChapter={(chId) => {
                      setSelectedChapter(chId);
                      setSelectedSectionId(undefined);
                    }}
                    initialSectionId={selectedSectionId}
                    progress={progress}
                    onToggleSectionDone={(secId) =>
                      commitProgress((p) => {
                        const alreadyDone = p.completedSections.includes(secId);
                        return {
                          ...p,
                          ...updateStreak(p),
                          completedSections: alreadyDone
                            ? p.completedSections.filter((x) => x !== secId)
                            : [...p.completedSections, secId],
                          xp: alreadyDone ? p.xp : (p.xp || 0) + 25,
                        };
                      })
                    }
                    onToggleFeynman={(secId) =>
                      commitProgress((p) => {
                        const already = p.feynmanChecked.includes(secId);
                        return {
                          ...p,
                          ...updateStreak(p),
                          feynmanChecked: already
                            ? p.feynmanChecked.filter((x) => x !== secId)
                            : [...p.feynmanChecked, secId],
                          xp: already ? p.xp : (p.xp || 0) + 10,
                        };
                      })
                    }
                    onSaveNote={(sectionId, note) =>
                      commitProgress((p) => ({
                        ...p,
                        sectionNotes: {
                          ...(p.sectionNotes || {}),
                          [sectionId]: note,
                        },
                      }))
                    }
                    onEarnXp={handleEarnXp}
                    onNavigate={handleNavigate}
                  />
                )}
                {activeTab === 'foundations' && (
                  <MathFoundationsPage
                    soundEnabled={progress.soundEnabled}
                    onEarnXp={handleEarnXp}
                    onStartChapter1={() => handleNavigate('chapters', 1, '1-1')}
                  />
                )}
                {activeTab === 'diagrams' && (
                  <DiagramsPage soundEnabled={progress.soundEnabled} />
                )}
                {activeTab === 'motion' && <MotionLabPage />}
                {activeTab === 'solver' && <PhysicsSolverPage />}
                {activeTab === 'flashcards' && (
                  <FlashcardsPage
                    initialChapter={filterChapter}
                    progress={progress}
                    onRateCard={(cardId, rating) =>
                      commitProgress((p) => ({
                        ...p,
                        ...updateStreak(p),
                        xp: (p.xp || 0) + (rating >= 3 ? 5 : 2),
                        cardStates: {
                          ...p.cardStates,
                          [cardId]: updateSM2(p.cardStates[cardId], rating),
                        },
                      }))
                    }
                    onFinishBlitz={(score: number, xpEarned: number) =>
                      commitProgress((p) => ({
                        ...p,
                        ...updateStreak(p),
                        xp: (p.xp || 0) + Math.max(0, xpEarned),
                        blitzHighScore: Math.max(p.blitzHighScore || 0, score),
                      }))
                    }
                  />
                )}
                {activeTab === 'predictions' && (
                  <WizariAndPredictionsPage
                    initialChapter={filterChapter}
                    progress={progress}
                    onToggleBookmark={(qId) =>
                      commitProgress((p) => ({
                        ...p,
                        bookmarkedQuestions: p.bookmarkedQuestions.includes(qId)
                          ? p.bookmarkedQuestions.filter((x) => x !== qId)
                          : [...p.bookmarkedQuestions, qId],
                      }))
                    }
                    onRecordWrong={(qId, isWrong) =>
                      commitProgress((p) => ({
                        ...p,
                        ...updateStreak(p),
                        xp: !isWrong ? (p.xp || 0) + 5 : p.xp,
                        wrongQuestionIds: isWrong
                          ? Array.from(new Set([...p.wrongQuestionIds, qId]))
                          : p.wrongQuestionIds.filter((x) => x !== qId),
                      }))
                    }
                  />
                )}
                {activeTab === 'exam' && (
                  <ExamSimulatorPage
                    progress={progress}
                    onFinishExam={(res: ExamHistoryItem, wrongIds: string[]) =>
                      commitProgress((p) => ({
                        ...p,
                        ...updateStreak(p),
                        xp: (p.xp || 0) + res.score * 4 + (res.percentage >= 80 ? 50 : 15),
                        examHistory: [res, ...p.examHistory],
                        wrongQuestionIds: Array.from(new Set([...p.wrongQuestionIds, ...wrongIds])),
                      }))
                    }
                  />
                )}
                {activeTab === 'planner' && (
                  <StudyPlannerPage
                    progress={progress}
                    onUpdatePlanner={(patch) =>
                      commitProgress((p) => ({
                        ...p,
                        ...updateStreak(p),
                        ...patch,
                      }))
                    }
                    onOpenChapter={(chId) => handleNavigate('chapters', chId)}
                  />
                )}
                {activeTab === 'units' && <UnitsAndFormulasPage />}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Fixed Native-Feel Mobile Bottom Navigation Bar (Shown <= 900px) */}
      <nav className="mobile-bottom-nav no-print" aria-label="مینۆی مۆبایل">
        <button
          className={`mobile-bottom-btn ${
            activeTab === 'dashboard' && !mobileNavOpen ? 'active' : ''
          }`}
          onClick={() => handleNavigate('dashboard')}
        >
          <Home size={19} />
          <span>سەرەکی</span>
        </button>

        <button
          className={`mobile-bottom-btn ${
            activeTab === 'chapters' && !mobileNavOpen ? 'active' : ''
          }`}
          onClick={() => handleNavigate('chapters')}
        >
          <BookOpen size={19} />
          <span>وانەکان</span>
        </button>

        <button
          className={`mobile-bottom-btn ${
            activeTab === 'flashcards' && !mobileNavOpen ? 'active' : ''
          }`}
          onClick={() => handleNavigate('flashcards')}
        >
          <Layers size={19} />
          <span>فلاش کارت</span>
        </button>

        <button
          className={`mobile-bottom-btn ${
            activeTab === 'predictions' && !mobileNavOpen ? 'active' : ''
          }`}
          onClick={() => handleNavigate('predictions')}
        >
          <Sparkles size={19} />
          <span>وزاری</span>
        </button>

        <button
          className={`mobile-bottom-btn ${mobileNavOpen || isOtherTabActive ? 'active' : ''}`}
          onClick={() => {
            playClick(progress.soundEnabled);
            setSettingsPopoverOpen(false);
            setAudioPopoverOpen(false);
            setMobileNavOpen((o) => !o);
          }}
        >
          <LayoutGrid size={19} />
          <span>هەموو</span>
        </button>
      </nav>

      {/* Smart TV 10-Foot Remote Control Shortcut Legend Bar */}
      {tvMode && (
        <div className="tv-remote-hud no-print" role="status" aria-label="ڕێبەری کۆنترۆڵی تەلەفزیۆن">
          <div className="tv-hud-brand">
            <Tv size={15} color="var(--accent)" />
            <span>دۆخی تەلەفزیۆنی زیرەک (١٠-فوت)</span>
          </div>
          <div className="tv-hud-keys">
            <span className="tv-hud-item"><kbd dir="ltr">▲▼◄►</kbd> جووڵە</span>
            <span className="tv-hud-item"><kbd dir="ltr">OK</kbd> هەڵبژاردن</span>
            <span className="tv-hud-item"><kbd dir="ltr">BACK</kbd> گەڕانەوە</span>
            <span className="tv-hud-item"><kbd dir="ltr">1–4</kbd> وەڵامی خێرا</span>
            <span className="tv-hud-item"><kbd dir="ltr">0</kbd> گۆڕینی ڕووکار</span>
          </div>
        </div>
      )}

      {/* Slide-over Study Tools Drawer (Opened from docked header button or Ctrl+T) */}
      <StudyToolsDrawer open={toolsOpen} onClose={() => setToolsOpen(false)} />
    </div>
  );
};

export default App;
