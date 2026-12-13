import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Compass,
  Calculator,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Layers,
  Hand,
  Award,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import { MathBlock, MathText } from '../components/MathText';
import { playClick, playCorrect, playLevelUp, playWrong } from '../utils/soundEngine';

interface MathFoundationsPageProps {
  soundEnabled?: boolean;
  onEarnXp?: (xp: number) => void;
  onStartChapter1?: () => void;
}

type ModuleTab = 'converter' | 'prefixes' | 'trig' | 'vectors' | 'quiz';

interface UnitOption {
  id: string;
  label: string;
  latex: string;
  toSi: number; // multiply by toSi to convert into category SI unit
  factorLatexToSi: string;
}

interface UnitCategory {
  id: string;
  title: string;
  siUnitId: string;
  defaultFromId: string;
  defaultValue: number;
  wizariTip: string;
  units: UnitOption[];
}

const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'angle',
    title: 'گۆشە (Angle)',
    siUnitId: 'rad',
    defaultFromId: 'deg',
    defaultValue: 270,
    wizariTip: 'لە هەموو یاساکانی خولانەوەدا (Δθ, ω, α) دەبێت گۆشە بە ڕادیەن (rad) بێت: 1 rev = 360° = 2π rad.',
    units: [
      { id: 'deg', label: 'پلە (deg)', latex: '^\\circ', toSi: Math.PI / 180, factorLatexToSi: '\\frac{\\pi}{180}' },
      { id: 'rad', label: 'ڕادیەن (rad — SI)', latex: '\\text{rad}', toSi: 1, factorLatexToSi: '1' },
      { id: 'rev', label: 'خول (rev)', latex: '\\text{rev}', toSi: 2 * Math.PI, factorLatexToSi: '2\\pi' },
    ],
  },
  {
    id: 'angVel',
    title: 'گۆشەخێرایی (ω)',
    siUnitId: 'rads',
    defaultFromId: 'rpm',
    defaultValue: 120,
    wizariTip: 'تەڵەی کلاسیکی بەشی ١: بۆ گۆڕینی rpm (خول/خولەک) بۆ rad/s هەمیشە جارانی 2π/60ی بکە!',
    units: [
      { id: 'rpm', label: 'خول/خولەک (rpm)', latex: '\\text{rpm}', toSi: (2 * Math.PI) / 60, factorLatexToSi: '\\frac{2\\pi}{60}' },
      { id: 'rads', label: 'rad/s (SI)', latex: '\\text{rad/s}', toSi: 1, factorLatexToSi: '1' },
      { id: 'revs', label: 'خول/چرکە (rev/s)', latex: '\\text{rev/s}', toSi: 2 * Math.PI, factorLatexToSi: '2\\pi' },
    ],
  },
  {
    id: 'length',
    title: 'درێژی (Length)',
    siUnitId: 'm',
    defaultFromId: 'nm',
    defaultValue: 500,
    wizariTip: 'لە بەشی ٧ (لەیزەر و دوو درز) درێژی شەپۆل بە nm (×10⁻⁹) و دووری درزەکان بە μm (×10⁻⁶) دەدرێت!',
    units: [
      { id: 'nm', label: 'نانۆمەتر (nm)', latex: '\\text{nm}', toSi: 1e-9, factorLatexToSi: '10^{-9}' },
      { id: 'um', label: 'مایکرۆمەتر (μm)', latex: '\\mu\\text{m}', toSi: 1e-6, factorLatexToSi: '10^{-6}' },
      { id: 'mm', label: 'ملیمەتر (mm)', latex: '\\text{mm}', toSi: 1e-3, factorLatexToSi: '10^{-3}' },
      { id: 'cm', label: 'سەنتیمەتر (cm)', latex: '\\text{cm}', toSi: 1e-2, factorLatexToSi: '10^{-2}' },
      { id: 'm', label: 'مەتر (m — SI)', latex: '\\text{m}', toSi: 1, factorLatexToSi: '1' },
    ],
  },
  {
    id: 'area',
    title: 'ڕووبەر (Area)',
    siUnitId: 'm2',
    defaultFromId: 'cm2',
    defaultValue: 25,
    wizariTip: 'زۆرترین هەڵەی قوتابیان لە بەشی ٥ و ٦: 1 cm² = (10⁻² m)² = 10⁻⁴ m² (نەک 10⁻²)! و 1 mm² = 10⁻⁶ m².',
    units: [
      { id: 'mm2', label: 'ملیمەتر چوارگۆشە (mm²)', latex: '\\text{mm}^2', toSi: 1e-6, factorLatexToSi: '10^{-6}' },
      { id: 'cm2', label: 'سەنتیمەتر چوارگۆشە (cm²)', latex: '\\text{cm}^2', toSi: 1e-4, factorLatexToSi: '10^{-4}' },
      { id: 'm2', label: 'مەتر چوارگۆشە (m² — SI)', latex: '\\text{m}^2', toSi: 1, factorLatexToSi: '1' },
    ],
  },
  {
    id: 'speed',
    title: 'خێرایی (Speed)',
    siUnitId: 'ms',
    defaultFromId: 'kmh',
    defaultValue: 72,
    wizariTip: 'بۆ گۆڕینی km/h بۆ m/s هەمیشە دابەش 3.6ی بکە (وەکو 36 km/h = 10 m/s و 72 km/h = 20 m/s)!',
    units: [
      { id: 'kmh', label: 'کیلۆمەتر/کاتژمێر (km/h)', latex: '\\text{km/h}', toSi: 1 / 3.6, factorLatexToSi: '\\frac{1}{3.6}' },
      { id: 'ms', label: 'مەتر/چرکە (m/s — SI)', latex: '\\text{m/s}', toSi: 1, factorLatexToSi: '1' },
    ],
  },
  {
    id: 'bfield',
    title: 'بواری موگناتیسی (B)',
    siUnitId: 'T',
    defaultFromId: 'mT',
    defaultValue: 45,
    wizariTip: 'لە یاسای فارادای و لۆرێنتزدا دەبێت B بە تێسلا (T) بێت: 1 mT = 10⁻³ T و 1 μT = 10⁻⁶ T.',
    units: [
      { id: 'uT', label: 'مایکرۆ تێسلا (μT)', latex: '\\mu\\text{T}', toSi: 1e-6, factorLatexToSi: '10^{-6}' },
      { id: 'mT', label: 'ملی تێسلا (mT)', latex: '\\text{mT}', toSi: 1e-3, factorLatexToSi: '10^{-3}' },
      { id: 'T', label: 'تێسلا (T — SI)', latex: '\\text{T}', toSi: 1, factorLatexToSi: '1' },
    ],
  },
  {
    id: 'cap',
    title: 'بارگەگری (C)',
    siUnitId: 'F',
    defaultFromId: 'uF',
    defaultValue: 40,
    wizariTip: 'لە سوڕی RLCدا بارگەگری (C) هەمیشە بە μF یان nF یان pF دەدرێت — بیرت نەچێت بیگۆڕیت بۆ فاراد (F)!',
    units: [
      { id: 'pF', label: 'پیکۆ فاراد (pF)', latex: '\\text{pF}', toSi: 1e-12, factorLatexToSi: '10^{-12}' },
      { id: 'nF', label: 'نانۆ فاراد (nF)', latex: '\\text{nF}', toSi: 1e-9, factorLatexToSi: '10^{-9}' },
      { id: 'uF', label: 'مایکرۆ فاراد (μF)', latex: '\\mu\\text{F}', toSi: 1e-6, factorLatexToSi: '10^{-6}' },
      { id: 'F', label: 'فاراد (F — SI)', latex: '\\text{F}', toSi: 1, factorLatexToSi: '1' },
    ],
  },
  {
    id: 'freq',
    title: 'لەرەلەر (Frequency)',
    siUnitId: 'Hz',
    defaultFromId: 'kHz',
    defaultValue: 2.5,
    wizariTip: 'شەپۆلی سەرووبیستن لە بەشی ٤ بە kHz و MHz دەپێورێت — هەمیشە بۆ Hz بیگۆڕە پێش یاسای v = fλ.',
    units: [
      { id: 'Hz', label: 'هێرتز (Hz — SI)', latex: '\\text{Hz}', toSi: 1, factorLatexToSi: '1' },
      { id: 'kHz', label: 'کیلۆ هێرتز (kHz)', latex: '\\text{kHz}', toSi: 1e3, factorLatexToSi: '10^{3}' },
      { id: 'MHz', label: 'مێگا هێرتز (MHz)', latex: '\\text{MHz}', toSi: 1e6, factorLatexToSi: '10^{6}' },
    ],
  },
];

const SI_PREFIX_ROWS = [
  { name: 'گێگا (Giga)', symbol: 'G', power: '10^{9}', example: 'لەرەلەری شەپۆلی مایکرۆوەیڤ و مەیزەر (بەشی ٧)', sampleLatex: '3\\text{ GHz} = 3 \\times 10^{9}\\text{ Hz}' },
  { name: 'مێگا (Mega)', symbol: 'M', power: '10^{6}', example: 'سۆناری پزیشکی (بەشی ٤) و شەپۆلی ڕادیۆی RLC (بەشی ٦)', sampleLatex: '5\\text{ MHz} = 5 \\times 10^{6}\\text{ Hz}' },
  { name: 'کیلۆ (Kilo)', symbol: 'k', power: '10^{3}', example: 'توانای تۆڕی کارەبا kW (بەشی ٦) و دەنگی بەرز kHz (بەشی ٤)', sampleLatex: '10\\text{ kW} = 10^{4}\\text{ W}' },
  { name: 'سەنتی (Centi)', symbol: 'c', power: '10^{-2}', example: 'درێژی بۆڕی و ژێ و نیوەتیرەی کۆیل (بەشی ١–٥)', sampleLatex: '50\\text{ cm} = 0.5\\text{ m}' },
  { name: 'ملی (Milli)', symbol: 'm', power: '10^{-3}', example: 'بواری موگناتیسی mT، خودموگنەکاری mH، تەزووی گەلڤانۆمیتەر mA', sampleLatex: '20\\text{ mH} = 2 \\times 10^{-2}\\text{ H}' },
  { name: 'مایکرۆ (Micro)', symbol: '\\mu', power: '10^{-6}', example: 'بارگەگری μF (بەشی ٦) و دووری نێوان درزەکانی یۆنگ μm (بەشی ٧)', sampleLatex: '4\\,\\mu\\text{F} = 4 \\times 10^{-6}\\text{ F}' },
  { name: 'نانۆ (Nano)', symbol: 'n', power: '10^{-9}', example: 'درێژی شەپۆلی ڕووناکی و تیشکی لەیزەر nm (بەشی ٧)', sampleLatex: '600\\text{ nm} = 6 \\times 10^{-7}\\text{ m}' },
  { name: 'پیکۆ (Pico)', symbol: 'p', power: '10^{-12}', example: 'بارگەگری زۆر بچووک لە سوڕە خێراکانی ACدا (بەشی ٦)', sampleLatex: '50\\text{ pF} = 5 \\times 10^{-11}\\text{ F}' },
];

const TRIG_ROWS = [
  { deg: '0^\\circ', rad: '0', sin: '0', cos: '1', tan: '0', dec: '0 / 1 / 0' },
  { deg: '30^\\circ', rad: '\\frac{\\pi}{6}', sin: '\\frac{1}{2}', cos: '\\frac{\\sqrt{3}}{2}', tan: '\\frac{1}{\\sqrt{3}}', dec: '0.50 / 0.866 / 0.577' },
  { deg: '37^\\circ', rad: '\\approx 0.646', sin: '\\frac{3}{5}', cos: '\\frac{4}{5}', tan: '\\frac{3}{4}', dec: '0.60 / 0.80 / 0.75' },
  { deg: '45^\\circ', rad: '\\frac{\\pi}{4}', sin: '\\frac{\\sqrt{2}}{2}', cos: '\\frac{\\sqrt{2}}{2}', tan: '1', dec: '0.707 / 0.707 / 1' },
  { deg: '53^\\circ', rad: '\\approx 0.925', sin: '\\frac{4}{5}', cos: '\\frac{3}{5}', tan: '\\frac{4}{3}', dec: '0.80 / 0.60 / 1.33' },
  { deg: '60^\\circ', rad: '\\frac{\\pi}{3}', sin: '\\frac{\\sqrt{3}}{2}', cos: '\\frac{1}{2}', tan: '\\sqrt{3}', dec: '0.866 / 0.50 / 1.732' },
  { deg: '90^\\circ', rad: '\\frac{\\pi}{2}', sin: '1', cos: '0', tan: '\\infty', dec: '1 / 0 / بێکۆتایی' },
];

const REARRANGE_EXAMPLES = [
  {
    title: '١. دەرهێنانی بڕێکی ژێر کەرت و دووجا (بەشی ١)',
    goal: 'دۆزینەوەی دووری $r$ لە یاسای کێشکردنی گشتیدا:',
    stepsLatex: 'F_g = G\\frac{m_1 m_2}{r^2} \\;\\Rightarrow\\; r^2 = \\frac{G m_1 m_2}{F_g} \\;\\Rightarrow\\; r = \\sqrt{\\frac{G m_1 m_2}{F_g}}',
    tip: 'هەر بڕێک لە ژێرەوەی کەرتێک بێت و بمانەوێت بیدۆزینەوە، جێگاکەی لەگەڵ لای چەپ ئاڵوگۆڕ بکە!',
  },
  {
    title: '٢. دەرهێنانی بڕێک لە ناو ڕەگی دووجادا (بەشی ٣)',
    goal: 'دۆزینەوەی درێژی پەت $L$ لە یاسای بەندۆڵی سادەدا:',
    stepsLatex: 'T = 2\\pi\\sqrt{\\frac{L}{g}} \\;\\xrightarrow{\\text{دووجاکردن}}\\; T^2 = 4\\pi^2 \\frac{L}{g} \\;\\Rightarrow\\; L = \\frac{g T^2}{4\\pi^2}',
    tip: 'یەکەم هەنگاو هەردوو لا دووجا بکە تا ڕەگەکە لابچێت، پاشان بڕەکە بە تەنها بهێڵەرەوە!',
  },
  {
    title: '٣. دەرهێنانی بارگەگری $C$ لە ژێرەوەدا (بەشی ٦)',
    goal: 'دۆزینەوەی $C$ کاتێک $X_C$ و $f$ دراون:',
    stepsLatex: 'X_C = \\frac{1}{2\\pi f C} \\;\\Rightarrow\\; C = \\frac{1}{2\\pi f X_C}',
    tip: 'تەنها $C$ و $X_C$ جێگای یەکتر دەگرنەوە — زۆر لە پرسیاری زرنگانەوەی بەشی ٦دا دووبارە دەبێتەوە!',
  },
  {
    title: '٤. دەرهێنانی بڕێک لە ناو فیساگۆرسدا (بەشی ١ و ٦)',
    goal: 'دۆزینەوەی $V_{LC}$ کاتێک $V_T$ و $V_R$ دراون:',
    stepsLatex: 'V_T = \\sqrt{V_R^2 + V_{LC}^2} \\;\\Rightarrow\\; V_T^2 = V_R^2 + V_{LC}^2 \\;\\Rightarrow\\; V_{LC} = \\sqrt{V_T^2 - V_R^2}',
    tip: 'هەرگیز نەنووسیت $V_{LC} = V_T - V_R$! دەبێت دووجایان لێدەربکەیت و پاشان ڕەگ وەربگریت.',
  },
];

interface ReadinessQuestion {
  id: string;
  tag: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

const READINESS_QUIZ: ReadinessQuestion[] = [
  {
    id: 'mf-q1',
    tag: 'گۆڕینی ڕووبەر',
    question: 'ڕووبەری کۆیلێک یەکسانە بە $25\\text{ cm}^2$. بە یەکەی پێوانەیی مەتر چوارگۆشە ($\\text{m}^2$) چەندە؟',
    options: [
      '$0.25\\text{ m}^2$',
      '$2.5 \\times 10^{-3}\\text{ m}^2$',
      '$2.5 \\times 10^{-2}\\text{ m}^2$',
      '$2.5 \\times 10^{-5}\\text{ m}^2$',
    ],
    correctIndex: 1,
    explanation: 'چونکە $1\\text{ cm}^2 = 10^{-4}\\text{ m}^2$ە: $25 \\times 10^{-4} = 2.5 \\times 10^{-3}\\text{ m}^2$.',
  },
  {
    id: 'mf-q2',
    tag: 'گۆشەخێرایی',
    question: 'پەپکەیەک بە خێرایی $120\\text{ rpm}$ (خول لە خولەکدا) دەسووڕێتەوە. گۆشەخێراییەکەی بە $\\text{rad/s}$ چەندە؟',
    options: ['$2\\pi\\text{ rad/s}$', '$120\\pi\\text{ rad/s}$', '$4\\pi\\text{ rad/s}$', '$60\\pi\\text{ rad/s}$'],
    correctIndex: 2,
    explanation: '$\\omega = 120 \\times \\frac{2\\pi}{60} = 2 \\times 2\\pi = 4\\pi\\text{ rad/s}$.',
  },
  {
    id: 'mf-q3',
    tag: 'پێشگری SI',
    question: 'درێژی شەپۆلی تیشکی لەیزەرێک $500\\text{ nm}$ە. بە مەتر ($\\text{m}$) یەکسانە بە چەند؟',
    options: [
      '$5 \\times 10^{-7}\\text{ m}$',
      '$5 \\times 10^{-9}\\text{ m}$',
      '$5 \\times 10^{-6}\\text{ m}$',
      '$5 \\times 10^{-5}\\text{ m}$',
    ],
    correctIndex: 0,
    explanation: 'نانۆ $= 10^{-9}$، کەواتە $500 \\times 10^{-9} = 5 \\times 10^2 \\times 10^{-9} = 5 \\times 10^{-7}\\text{ m}$.',
  },
  {
    id: 'mf-q4',
    tag: 'توانای ١٠',
    question: 'ئەنجامی دابەشکردنی $\\frac{4 \\times 10^{-7}}{2 \\times 10^{-2}}$ بەبێ ژمێریار چەندە؟',
    options: ['$2 \\times 10^{-9}$', '$2 \\times 10^{5}$', '$8 \\times 10^{-5}$', '$2 \\times 10^{-5}$'],
    correctIndex: 3,
    explanation: '$\\frac{4}{2} = 2$ و تواناکان لێدەردەکرێن: $-7 - (-2) = -7 + 2 = -5 \\implies 2 \\times 10^{-5}$.',
  },
  {
    id: 'mf-q5',
    tag: 'سێگۆشەزانی',
    question: 'لە سێگۆشەی بەناوبانگی $(3, 4, 5)$دا، بەهاکانی $\\sin 37^\\circ$ و $\\cos 37^\\circ$ کامانەن؟',
    options: [
      '$\\sin 37^\\circ = 0.8 ,\\; \\cos 37^\\circ = 0.6$',
      '$\\sin 37^\\circ = 0.6 ,\\; \\cos 37^\\circ = 0.8$',
      '$\\sin 37^\\circ = 0.5 ,\\; \\cos 37^\\circ = 0.866$',
      '$\\sin 37^\\circ = 0.707 ,\\; \\cos 37^\\circ = 0.707$',
    ],
    correctIndex: 1,
    explanation: 'گۆشەی بچووکتر ($37^\\circ$) بەرامبەر لا بچووکەکەیە ($3$): $\\sin 37^\\circ = 3/5 = 0.6$ و $\\cos 37^\\circ = 4/5 = 0.8$.',
  },
  {
    id: 'mf-q6',
    tag: 'گۆڕینی هاوکێشە',
    question: 'لە یاسای کاتی لەرەی بەندۆڵ $T = 2\\pi\\sqrt{\\frac{L}{g}}$دا، ئەگەر $L$ بە تەنها دەربهێنین کامەیە؟',
    options: [
      '$L = \\frac{T g}{2\\pi}$',
      '$L = \\frac{4\\pi^2 g}{T^2}$',
      '$L = \\frac{g T^2}{4\\pi^2}$',
      '$L = \\frac{T^2}{4\\pi^2 g}$',
    ],
    correctIndex: 2,
    explanation: 'هەردوو لا دووجا دەکەین: $T^2 = 4\\pi^2 \\frac{L}{g} \\implies L = \\frac{g T^2}{4\\pi^2}$.',
  },
  {
    id: 'mf-q7',
    tag: 'ئاڕاستەدارەکان',
    question: 'دوو ئاڕاستەداری ستوون لەسەر یەکتر ($90^\\circ$) بڕەکانیان $6\\text{ N}$ و $8\\text{ N}$ە. بڕی ئەنجامەکەیان چەندە؟',
    options: ['$10\\text{ N}$', '$14\\text{ N}$', '$2\\text{ N}$', '$48\\text{ N}$'],
    correctIndex: 0,
    explanation: 'بۆ دوو ئاڕاستەداری ستوون فیساگۆرس بەکاردێنین: $R = \\sqrt{6^2 + 8^2} = \\sqrt{36 + 64} = \\sqrt{100} = 10\\text{ N}$.',
  },
  {
    id: 'mf-q8',
    tag: 'یاسای دەستی ڕاست',
    question: 'لە یاسای دەستی ڕاستی سێیەمدا (هێزی موگناتیسی لۆرێنتز)، بۆ  کام لای دەستی ڕاست ئاراستەی هێز نیشان دەدات؟',
    options: [
      'پەنجەگەورە',
      'ناولەپی دەستی ڕاست',
      'پەنجە درێژکراوەکان',
      'پشتەدەستی ڕاست (پێچەوانەی ناولەپ)',
    ],
    correctIndex: 3,
    explanation:
      'لە دەستی ڕاستدا: پەنجەکان $= \\vec{B}$، پەنجەگەورە $= \\vec{v}$، ناولەپ $= \\vec{F}_m$ بۆ بارگەی پۆزەتیڤ ($+$)، و  بۆ بارگەی نێگەتیڤ ($-$)!',
  },
];

function formatSmartNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e6 || abs < 1e-3) {
    const [m, e] = n.toExponential(4).split('e');
    return `${parseFloat(m)} × 10^${parseInt(e, 10)}`;
  }
  return Number(n.toPrecision(6)).toString();
}

function formatLatexNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e6 || abs < 1e-3) {
    const [m, e] = n.toExponential(3).split('e');
    return `${parseFloat(m)} \\times 10^{${parseInt(e, 10)}}`;
  }
  return Number(n.toPrecision(5)).toString();
}

export const MathFoundationsPage: React.FC<MathFoundationsPageProps> = ({
  soundEnabled = true,
  onEarnXp,
  onStartChapter1,
}) => {
  const [activeTab, setActiveTab] = useState<ModuleTab>('converter');

  // --- Module 1: Unit Converter State ---
  const [catId, setCatId] = useState<string>(UNIT_CATEGORIES[0].id);
  const activeCat = useMemo(
    () => UNIT_CATEGORIES.find((c) => c.id === catId) || UNIT_CATEGORIES[0],
    [catId]
  );
  const [fromUnitId, setFromUnitId] = useState<string>(UNIT_CATEGORIES[0].defaultFromId);
  const [toUnitId, setToUnitId] = useState<string>(UNIT_CATEGORIES[0].siUnitId);
  const [inputVal, setInputVal] = useState<string>(String(UNIT_CATEGORIES[0].defaultValue));

  // --- Module 5: Readiness Quiz State ---
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [xpAwarded, setXpAwarded] = useState(false);

  const selectCategory = (cat: UnitCategory) => {
    playClick(soundEnabled);
    setCatId(cat.id);
    setFromUnitId(cat.defaultFromId);
    setToUnitId(cat.siUnitId);
    setInputVal(String(cat.defaultValue));
  };

  const fromUnit = activeCat.units.find((u) => u.id === fromUnitId) || activeCat.units[0];
  const toUnit = activeCat.units.find((u) => u.id === toUnitId) || activeCat.units[activeCat.units.length - 1];
  const numericVal = parseFloat(inputVal);
  const validNum = Number.isFinite(numericVal) ? numericVal : 0;
  const valueInSi = validNum * fromUnit.toSi;
  const convertedVal = valueInSi / toUnit.toSi;

  const conversionLatex = useMemo(() => {
    if (fromUnit.id === toUnit.id) {
      return `${formatLatexNumber(validNum)}\\;${fromUnit.latex} = ${formatLatexNumber(convertedVal)}\\;${toUnit.latex}`;
    }
    if (toUnit.id === activeCat.siUnitId) {
      return `${formatLatexNumber(validNum)}\\;${fromUnit.latex} \\times ${fromUnit.factorLatexToSi} = ${formatLatexNumber(convertedVal)}\\;${toUnit.latex}`;
    }
    if (fromUnit.id === activeCat.siUnitId) {
      return `\\frac{${formatLatexNumber(validNum)}\\;${fromUnit.latex}}{${toUnit.factorLatexToSi}} = ${formatLatexNumber(convertedVal)}\\;${toUnit.latex}`;
    }
    return `${formatLatexNumber(validNum)}\\;${fromUnit.latex} \\xrightarrow{\\times ${fromUnit.factorLatexToSi}} ${formatLatexNumber(valueInSi)}\\;\\text{SI} \\xrightarrow{\\div ${toUnit.factorLatexToSi}} ${formatLatexNumber(convertedVal)}\\;${toUnit.latex}`;
  }, [activeCat.siUnitId, convertedVal, fromUnit, toUnit, validNum, valueInSi]);

  const answeredCount = Object.keys(answers).length;
  const correctCount = READINESS_QUIZ.filter((q) => answers[q.id] === q.correctIndex).length;
  const quizComplete = answeredCount === READINESS_QUIZ.length;

  const handleSelectQuizOption = (q: ReadinessQuestion, optIdx: number) => {
    if (answers[q.id] !== undefined) return;
    const isCorrect = optIdx === q.correctIndex;
    if (isCorrect) playCorrect(soundEnabled);
    else playWrong(soundEnabled);

    const nextAnswers = { ...answers, [q.id]: optIdx };
    setAnswers(nextAnswers);

    if (Object.keys(nextAnswers).length === READINESS_QUIZ.length && !xpAwarded) {
      setXpAwarded(true);
      playLevelUp(soundEnabled);
      onEarnXp?.(20);
    }
  };

  const resetQuiz = () => {
    playClick(soundEnabled);
    setAnswers({});
  };

  const TABS: { id: ModuleTab; label: string; icon: React.ReactNode }[] = [
    { id: 'converter', label: 'گۆڕەری زیندووی یەکەکان', icon: <ArrowLeftRight size={15} /> },
    { id: 'prefixes', label: 'پێشگرەکانی SI', icon: <Layers size={15} /> },
    { id: 'trig', label: 'گۆشە و بیرکاری بێ ژمێریار', icon: <Calculator size={15} /> },
    { id: 'vectors', label: 'ئاڕاستەدارەکان و ٣ یاسای دەستی ڕاست', icon: <Hand size={15} /> },
    { id: 'quiz', label: `تاقیکردنەوەی ئامادەیی (${answeredCount}/8)`, icon: <Award size={15} /> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Executive Header Card */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.12), rgba(99, 102, 241, 0.10))',
          borderColor: 'rgba(56, 189, 248, 0.28)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div style={{ maxWidth: 740 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
            <span className="pill pill-blue">
              <Sparkles size={13} /> یەکەم هەنگاوی خوێندنی خۆیی
            </span>
            <span className="pill pill-emerald">١٠٠٪ ئۆفلاین — بەشی ١ تا ٧</span>
          </div>
          <h1 style={{ fontSize: 22, margin: 0 }}>
            لە سفرەوە بۆ فیزیا — بنەماکانی بیرکاری و گۆڕینی یەکەکان
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 6, lineHeight: 1.8 }}>
            پێش ئەوەی دەست بە خوێندنی بەشی یەکەم بکەیت، لێرەدا هەموو گۆڕینی یەکەکان، پێشگرەکانی SI، گۆشەکانی بێ ژمێریار، دەرهێنانی نەزانراو لە هاوکێشە، و هەر ٣ یاساکەی دەستی ڕاست بە ئاسانی فێرببە!
          </p>
        </div>

        {onStartChapter1 && (
          <button
            className="btn btn-primary"
            onClick={() => {
              playClick(soundEnabled);
              onStartChapter1();
            }}
          >
            چوون بۆ بەشی یەکەم
            <ArrowLeft size={16} />
          </button>
        )}
      </div>

      {/* Module Navigation Tabs */}
      <div className="tabs-bar" style={{ marginBottom: 0 }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => {
              playClick(soundEnabled);
              setActiveTab(t.id);
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* =====================================================================
          MODULE 1: LIVE INTERACTIVE OFFLINE UNIT CONVERTER
         ===================================================================== */}
      {activeTab === 'converter' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Category Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {UNIT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                className={`btn ${catId === cat.id ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '7px 13px', fontSize: 13 }}
                onClick={() => selectCategory(cat)}
              >
                {cat.title}
              </button>
            ))}
          </div>

          {/* Converter Main Card */}
          <div className="card converter-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h2 style={{ fontSize: 18, margin: 0 }}>{activeCat.title}</h2>
              <span className="pill pill-gold">یەکەی ستانداردی SI: {activeCat.units.find((u) => u.id === activeCat.siUnitId)?.label}</span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 14,
                alignItems: 'end',
              }}
            >
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>ژمارەکە بنووسە:</span>
                <input
                  dir="ltr"
                  type="number"
                  step="any"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border-strong)',
                    background: 'var(--bg-input)',
                    fontSize: 17,
                    fontWeight: 800,
                    fontFamily: 'Consolas, monospace',
                    textAlign: 'left',
                  }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>لە یەکەی:</span>
                <select
                  value={fromUnit.id}
                  onChange={(e) => setFromUnitId(e.target.value)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border-strong)',
                    background: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    fontSize: 13.5,
                    fontWeight: 700,
                  }}
                >
                  {activeCat.units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>بۆ یەکەی:</span>
                <select
                  value={toUnit.id}
                  onChange={(e) => setToUnitId(e.target.value)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border-strong)',
                    background: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    fontSize: 13.5,
                    fontWeight: 700,
                  }}
                >
                  {activeCat.units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                className="btn btn-secondary"
                onClick={() => {
                  playClick(soundEnabled);
                  setFromUnitId(toUnit.id);
                  setToUnitId(fromUnit.id);
                }}
                style={{ height: 44 }}
              >
                <ArrowLeftRight size={15} /> ئاڵوگۆڕکردن
              </button>
            </div>

            {/* Highlighted Live Result + KaTeX Step */}
            <div
              style={{
                padding: '16px 18px',
                borderRadius: 14,
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.13), rgba(56, 189, 248, 0.10))',
                border: '1px solid rgba(52, 211, 153, 0.36)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-emerald)' }}>ئەنجامی گۆڕاو:</span>
                <div
                  dir="ltr"
                  style={{
                    fontSize: 28,
                    fontWeight: 800,
                    fontFamily: 'Consolas, monospace',
                    color: 'var(--text-primary)',
                  }}
                >
                  {formatSmartNumber(convertedVal)}{' '}
                  <span style={{ fontSize: 18, color: 'var(--accent-emerald)' }}>
                    <MathBlock latex={toUnit.latex} />
                  </span>
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>هەنگاوی گۆڕین بە بیرکاری:</div>
                <MathBlock latex={conversionLatex} display />
              </div>
            </div>

            {/* All Units Quick Table for Current Input */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))',
                gap: 10,
              }}
            >
              {activeCat.units.map((u) => {
                const v = valueInSi / u.toSi;
                const isSi = u.id === activeCat.siUnitId;
                return (
                  <div
                    key={u.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 11,
                      background: 'var(--bg-input)',
                      border: isSi ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid var(--border)',
                    }}
                  >
                    <div style={{ fontSize: 11.5, color: isSi ? 'var(--accent)' : 'var(--text-secondary)', fontWeight: 700 }}>
                      {u.label}
                    </div>
                    <div dir="ltr" style={{ fontSize: 15, fontWeight: 800, fontFamily: 'Consolas, monospace', marginTop: 3 }}>
                      {formatSmartNumber(v)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="callout callout-gold" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={18} color="var(--accent-gold)" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 13.5 }}>{activeCat.wizariTip}</span>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODULE 2: SI PREFIXES TABLE
         ===================================================================== */}
      {activeTab === 'prefixes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>خشتەی پێشگرە پێوانەییەکانی سیستەمی نێودەوڵەتی (SI)</h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
              <MathText text={'هەر کاتێک لە پرسیارێکدا پیتێک لە پێش یەکەکە هات (وەک $\\text{mT}$ یان $\\mu\\text{F}$ یان $\\text{nm}$)، ڕاستەوخۆ بە توانای $10$ی خشتەکەی خوارەوە جێگاکەی بگرەوە!'} />
            </p>
            <div style={{ overflowX: 'auto' }}>
              <table className="styled-table">
                <thead>
                  <tr>
                    <th>ناوی پێشگر</th>
                    <th>هێما</th>
                    <th>هاوکۆلکە</th>
                    <th>نموونەی گۆڕین</th>
                    <th>لە کوێی فیزیای ١٢ دێتەوە؟</th>
                  </tr>
                </thead>
                <tbody>
                  {SI_PREFIX_ROWS.map((row) => (
                    <tr key={row.name}>
                      <td><strong>{row.name}</strong></td>
                      <td>
                        <span className="pill pill-blue">
                          <MathBlock latex={row.symbol} />
                        </span>
                      </td>
                      <td>
                        <strong style={{ color: 'var(--accent-gold)' }}>
                          <MathBlock latex={row.power} />
                        </strong>
                      </td>
                      <td>
                        <MathBlock latex={row.sampleLatex} />
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{row.example}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid-2">
            <div className="callout callout-rose" style={{ margin: 0 }}>
              <strong style={{ color: 'var(--accent-rose)', display: 'block', marginBottom: 6 }}>
                وریای یەکە دووجاکان (ڕووبەر) ببە!
              </strong>
              <p style={{ fontSize: 13.5, lineHeight: 1.8 }}>
                کاتێک یەکەیەک دووجای لەسەرە، پێشگرەکەش دووجا دەکرێت!
              </p>
              <MathBlock
                latex={'1\\text{ cm}^2 = (10^{-2}\\text{ m})^2 = 10^{-4}\\text{ m}^2 \\; , \\quad 1\\text{ mm}^2 = (10^{-3}\\text{ m})^2 = 10^{-6}\\text{ m}^2'}
                display
              />
            </div>

            <div className="callout callout-emerald" style={{ margin: 0 }}>
              <strong style={{ color: 'var(--accent-emerald)', display: 'block', marginBottom: 6 }}>
                گۆڕینی پێچەوانە (بۆ یەکەی بچووکتر یان گەورەتر)
              </strong>
              <p style={{ fontSize: 13.5, lineHeight: 1.8 }}>
                <MathText text={'لە پێشگرەوە بۆ SI: ڕاستەوخۆ لێکدان لە تواناکەی بکە (وەک $4\\,\\mu\\text{F} = 4 \\times 10^{-6}\\text{ F}$). لە SIەوە بۆ پێشگر: نیشانەی تواناکە پێچەوانە بکە (وەک $0.005\\text{ T} = 0.005 \\times 10^{+3}\\text{ mT} = 5\\text{ mT}$)!'} />
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODULE 3: TRIG TABLE, NO-CALCULATOR TRICKS & FORMULA REARRANGING
         ===================================================================== */}
      {activeTab === 'trig' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="grid-2">
            {/* Trig Table */}
            <div className="card">
              <h2 style={{ fontSize: 17.5, marginBottom: 10 }}>خشتەی گۆشە بەناوبانگەکانی وزاری</h2>
              <div style={{ overflowX: 'auto' }}>
                <table className="styled-table trig-table">
                  <thead>
                    <tr>
                      <th>گۆشە <MathBlock latex={'\\theta'} /></th>
                      <th><MathBlock latex={'\\sin\\theta'} /></th>
                      <th><MathBlock latex={'\\cos\\theta'} /></th>
                      <th><MathBlock latex={'\\tan\\theta'} /></th>
                      <th>دەیەیی</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TRIG_ROWS.map((r) => (
                      <tr key={r.deg}>
                        <td><strong><MathBlock latex={r.deg} /></strong></td>
                        <td><MathBlock latex={r.sin} /></td>
                        <td><MathBlock latex={r.cos} /></td>
                        <td><MathBlock latex={r.tan} /></td>
                        <td dir="ltr" style={{ fontFamily: 'Consolas, monospace', fontSize: 12, color: 'var(--text-secondary)' }}>
                          {r.dec}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3-4-5 Triangle + Mental Math Tricks */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="card">
                <h3 style={{ fontSize: 16, marginBottom: 10 }}>
                  <MathText text={'سێگۆشەی زێڕینی $(3, 4, 5)$ بۆ گۆشەکانی $37^\\circ$ و $53^\\circ$'} />
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <div dir="ltr" style={{ flexShrink: 0 }}>
                    <svg direction="ltr" viewBox="0 0 240 155" style={{ width: 220, height: 145, borderRadius: 12, background: '#0a1222', direction: 'ltr', display: 'block' }}>
                      <polygon points="30,130 190,130 190,30" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" strokeWidth="2.5" />
                      <rect x="176" y="116" width="14" height="14" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
                      <text x="108" y="147" fill="#34d399" fontSize="14" fontWeight="800" textAnchor="middle">4</text>
                      <text x="206" y="84" fill="#fbbf24" fontSize="14" fontWeight="800" textAnchor="middle">3</text>
                      <text x="95" y="72" fill="#fb7185" fontSize="14" fontWeight="800" textAnchor="middle">5</text>
                      <text x="58" y="122" fill="#e2e8f0" fontSize="12" fontWeight="700">37°</text>
                      <text x="164" y="56" fill="#e2e8f0" fontSize="12" fontWeight="700">53°</text>
                    </svg>
                  </div>
                  <div style={{ flex: 1, fontSize: 13.5, lineHeight: 1.85 }}>
                    <MathText text={'لە سێگۆشەی گۆشەوەستاوی $(3, 4, 5)$دا، گۆشەی بچووک ($37^\\circ$) هەمیشە بەرامبەر لا بچووکەکەیە ($3$) و گۆشەی گەورە ($53^\\circ$) بەرامبەر لا گەورەکەیە ($4$)! بۆیە:'} />
                    <div style={{ marginTop: 6 }}>
                      <MathBlock
                        latex={'\\begin{aligned} \\sin 37^\\circ &= \\cos 53^\\circ = 0.6 \\\\ \\sin 53^\\circ &= \\cos 37^\\circ = 0.8 \\end{aligned}'}
                        display
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="card mental-math-grid">
                <h3 style={{ fontSize: 16, marginBottom: 10 }}>فێڵەکانی ژمێرکاری خێرا بێ ژمێریار</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                  <div className="card" style={{ padding: 10, background: 'var(--bg-input)' }}>
                    <MathBlock latex={'\\pi \\approx 3.14 \\; , \\; 2\\pi \\approx 6.28'} />
                  </div>
                  <div className="card" style={{ padding: 10, background: 'var(--bg-input)' }}>
                    <MathBlock latex={'\\pi^2 \\approx 9.87 \\approx 10 \\approx g'} />
                  </div>
                  <div className="card" style={{ padding: 10, background: 'var(--bg-input)' }}>
                    <MathBlock latex={'\\sqrt{2} \\approx 1.414 \\; , \\; \\frac{1}{\\sqrt{2}} \\approx 0.707'} />
                  </div>
                  <div className="card" style={{ padding: 10, background: 'var(--bg-input)', overflowX: 'auto' }}>
                    <MathBlock latex={'\\begin{aligned} 10^a \\times 10^b &= 10^{a+b} \\\\ \\frac{10^a}{10^b} &= 10^{a-b} \\end{aligned}'} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Step Formula Rearranging Guide */}
          <div className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>چۆن هاوکێشە بگۆڕیت و بڕی نەزانراو بە تەنها دەربهێنیت؟</h2>
            <div className="grid-2">
              {REARRANGE_EXAMPLES.map((ex) => (
                <div key={ex.title} className="card" style={{ background: 'var(--bg-input)', padding: 14 }}>
                  <strong style={{ fontSize: 14.5, color: 'var(--accent)' }}>{ex.title}</strong>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                    <MathText text={ex.goal} />
                  </div>
                  <MathBlock latex={ex.stepsLatex} display />
                  <div style={{ fontSize: 12.5, color: 'var(--accent-emerald)', marginTop: 4 }}>
                    <MathText text={ex.tip} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODULE 4: VECTORS & ALL 3 RIGHT-HAND RULES
         ===================================================================== */}
      {activeTab === 'vectors' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Vector Addition & Components */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Compass size={18} color="var(--accent)" />
              <h2 style={{ fontSize: 18, margin: 0 }}>چوار یاساکەی ئاڕاستەدارەکان (Vectors) لە فیزیادا</h2>
            </div>

            <div className="grid-2" style={{ alignItems: 'center' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                <div className="card" style={{ background: 'var(--bg-input)', padding: 12 }}>
                  <span className="pill pill-emerald" style={{ marginBottom: 6 }}>١. هەمان ئاراستە (0°)</span>
                  <MathBlock latex={'R = A + B'} display />
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>کۆیان دەکەیتەوە (وەک دوو بواری موگناتیسی هاوئاراستە).</div>
                </div>
                <div className="card" style={{ background: 'var(--bg-input)', padding: 12 }}>
                  <span className="pill pill-rose" style={{ marginBottom: 6 }}>٢. پێچەوانە (180°)</span>
                  <MathBlock latex={'R = |A - B|'} display />
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>گەورەکە کەم بچووکەکە، بە ئاراستەی گەورەکە.</div>
                </div>
                <div className="card" style={{ background: 'var(--bg-input)', padding: 12 }}>
                  <span className="pill pill-blue" style={{ marginBottom: 6 }}>٣. ستوون (90°)</span>
                  <MathBlock latex={'R = \\sqrt{A^2 + B^2}'} display />
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    <MathText text={'یاسای فیساگۆرس (وەک $a_{\\text{total}}$ لە بەشی ١ و $Z$ لە بەشی ٦).'} />
                  </div>
                </div>
                <div className="card" style={{ background: 'var(--bg-input)', padding: 12 }}>
                  <span className="pill pill-gold" style={{ marginBottom: 6 }}>٤. شیکردنەوە (پێکهاتە)</span>
                  <MathBlock
                    latex={'\\begin{aligned} F_x &= F\\cos\\theta \\\\ F_y &= F\\sin\\theta \\end{aligned}'}
                    display
                  />
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    <MathText text={'نزیکی گۆشە هەمیشە $\\cos$ و دووری گۆشە $\\sin$ە!'} />
                  </div>
                </div>
              </div>

              {/* Crisp LTR Vector Component SVG */}
              <div dir="ltr" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <svg direction="ltr" viewBox="0 0 340 200" style={{ width: '100%', maxWidth: 360, borderRadius: 14, background: '#0a1222', border: '1px solid var(--border)', direction: 'ltr', display: 'block' }}>
                  <defs>
                    <marker id="vArrCyan" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                      <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
                    </marker>
                    <marker id="vArrGold" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                      <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
                    </marker>
                    <marker id="vArrGreen" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                      <path d="M0,0 L8,4 L0,8 Z" fill="#34d399" />
                    </marker>
                  </defs>
                  <line x1="40" y1="165" x2="310" y2="165" stroke="#334155" strokeWidth="1.5" />
                  <line x1="40" y1="165" x2="40" y2="20" stroke="#334155" strokeWidth="1.5" />
                  {/* Fx */}
                  <line x1="40" y1="165" x2="245" y2="165" stroke="#34d399" strokeWidth="3.2" markerEnd="url(#vArrGreen)" />
                  {/* Fy */}
                  <line x1="40" y1="165" x2="40" y2="48" stroke="#fbbf24" strokeWidth="3.2" markerEnd="url(#vArrGold)" />
                  <line x1="250" y1="165" x2="250" y2="45" stroke="rgba(251,191,36,0.4)" strokeWidth="1.5" strokeDasharray="5 4" />
                  <line x1="40" y1="45" x2="250" y2="45" stroke="rgba(52,211,153,0.4)" strokeWidth="1.5" strokeDasharray="5 4" />
                  {/* F resultant */}
                  <line x1="40" y1="165" x2="246" y2="48" stroke="#38bdf8" strokeWidth="3.8" markerEnd="url(#vArrCyan)" />
                  <path d="M 92,165 A 52,52 0 0,0 84,139" fill="none" stroke="#f8fafc" strokeWidth="1.8" />
                  <text x="98" y="156" fill="#f8fafc" fontSize="13" fontWeight="700">θ</text>
                  <text x="145" y="96" fill="#38bdf8" fontSize="15" fontWeight="800">F</text>
                  <text x="145" y="186" fill="#34d399" fontSize="13" fontWeight="700" textAnchor="middle">Fx = F cos(θ)</text>
                  <text x="108" y="34" fill="#fbbf24" fontSize="13" fontWeight="700">Fy = F sin(θ)</text>
                </svg>
                <div dir="rtl" style={{ display: 'flex', gap: 12, fontSize: 12.5 }}>
                  <span className="pill pill-rose">⊗ = بۆ ناو لاپەڕە (دواوەی تیر)</span>
                  <span className="pill pill-emerald">⊙ = بۆ دەرەوەی لاپەڕە (نووکی تیر)</span>
                </div>
              </div>
            </div>
          </div>

          {/* All 3 Right-Hand Rules Side-by-Side */}
          <div className="card">
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>هەر سێ یاساکەی دەستی ڕاست لە یەک شوێندا (هەرگیز تێکەڵیان مەکە!)</h2>
            <div className="grid-3">
              <div className="card" style={{ background: 'var(--bg-input)', borderTop: '3px solid #818cf8' }}>
                <span className="pill pill-purple" style={{ marginBottom: 8 }}>یاسای ١ — بەشی ٢ (زەبر)</span>
                <h3 style={{ fontSize: 15.5, marginBottom: 8 }}>
                  <MathText text={'ئاراستەی زەبر ($\\vec{\\tau}$) و $\\vec{\\omega}$'} />
                </h3>
                <ul style={{ paddingRight: 18, fontSize: 13, lineHeight: 1.85, color: 'var(--text-secondary)' }}>
                  <li>پەنجەکانی دەستی ڕاست بە ئاراستەی خولانەوە بچەمێنەرەوە.</li>
                  <li><MathText text={'پەنجەگەورە ئاراستەی تەوەرەی $\\vec{\\tau}$ یان $\\vec{\\omega}$ نیشان دەدات.'} /></li>
                  <li><MathText text={'پێچەوانەی کاتژمێر = پۆزەتیڤ ($+$، دەرەوە $\\odot$).'} /></li>
                  <li><MathText text={'لەگەڵ کاتژمێر = نێگەتیڤ ($-$، ناوەوە $\\otimes$).'} /></li>
                </ul>
              </div>

              <div className="card" style={{ background: 'var(--bg-input)', borderTop: '3px solid #38bdf8' }}>
                <span className="pill pill-blue" style={{ marginBottom: 8 }}>یاسای ٢ — بەشی ٥-٢ (بوار)</span>
                <h3 style={{ fontSize: 15.5, marginBottom: 8 }}>
                  <MathText text={'ئاراستەی بواری موگناتیسی ($\\vec{B}$)'} />
                </h3>
                <ul style={{ paddingRight: 18, fontSize: 13, lineHeight: 1.85, color: 'var(--text-secondary)' }}>
                  <li><MathText text={'تەلی ڕاست: پەنجەگەورە لەگەڵ تەزووی نەریتی ($I$) $\\to$ پەنجەکان ئاراستەی بازنەی $\\vec{B}$ن.'} /></li>
                  <li><MathText text={'لوولپێچ و ئەڵقە: پەنجەکان بە ئاراستەی تەزووی ناو پێچەکان $\\to$ پەنجەگەورە ڕوو لە جەمسەری باکوور ($N$) دەکات.'} /></li>
                  <li><MathText text={'تەڵە: جووڵەی ئەلیکترۆن پێچەوانەی تەزووی نەریتی $I$یە!'} /></li>
                </ul>
              </div>

              <div className="card" style={{ background: 'var(--bg-input)', borderTop: '3px solid #fb7185' }}>
                <span className="pill pill-rose" style={{ marginBottom: 8 }}>یاسای ٣ — بەشی ٥-٣ (هێز)</span>
                <h3 style={{ fontSize: 15.5, marginBottom: 8 }}>
                  <MathText text={'ئاراستەی هێزی لۆرێنتز ($\\vec{F}_m$)'} />
                </h3>
                <ul style={{ paddingRight: 18, fontSize: 13, lineHeight: 1.85, color: 'var(--text-secondary)' }}>
                  <li><MathText text={'پەنجە درێژکراوەکان = ئاراستەی بواری موگناتیسی ($\\vec{B}$).'} /></li>
                  <li><MathText text={'پەنجەگەورە = ئاراستەی خێرایی ($\\vec{v}$) یان تەزوو ($I$).'} /></li>
                  <li><MathText text={'ناولەپی دەستی ڕاست = هێز لەسەر بارگەی پۆزەتیڤ ($+q$) و تەل.'} /></li>
                  <li><MathText text={'پشتەدەستی ڕاست = هێز لەسەر بارگەی نێگەتیڤ ($-q$)!'} /></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODULE 5: 8-QUESTION INTERACTIVE READINESS CHECK
         ===================================================================== */}
      {activeTab === 'quiz' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Quiz Header & Score Progress */}
          <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: 18, margin: 0 }}>تاقیکردنەوەی ئامادەیی بیرکاری (٨ پرسیاری خێرا)</h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                وەڵامی هەر ٨ پرسیارەکە بدەرەوە بۆ مسۆگەرکردنی <b dir="ltr">+20 XP</b> و دڵنیابوون لە ئامادەیی تەواوت بۆ بەشەکانی ١ تا ٧!
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="pill pill-emerald" dir="ltr">
                {correctCount} / {READINESS_QUIZ.length}
              </span>
              <button className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={resetQuiz}>
                <RotateCcw size={14} /> دووبارەکردنەوە
              </button>
            </div>
          </div>

          {/* Completion Banner */}
          {quizComplete && (
            <div
              className="card"
              style={{
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.16), rgba(56, 189, 248, 0.14))',
                borderColor: 'rgba(52, 211, 153, 0.48)',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 800, color: 'var(--accent-emerald)', fontSize: 16 }}>
                  <Award size={20} />
                  <span>ئافەرین! تاقیکردنەوەی ئامادەییت تەواو کرد</span>
                  <span className="pill pill-gold" dir="ltr">+20 XP</span>
                </div>
                <p style={{ fontSize: 13.5, marginTop: 4, color: 'var(--text-primary)' }}>
                  ئەنجامەکەت: <b>{correctCount} لە ٨</b> ({Math.round((correctCount / READINESS_QUIZ.length) * 100)}٪) — ئێستا ئامادەیت بۆ دەستپێکردنی گەشتی ١٠٠ی وزاری لە بەشی یەکەمەوە!
                </p>
              </div>
              {onStartChapter1 && (
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    playClick(soundEnabled);
                    onStartChapter1();
                  }}
                >
                  دەستپێکردنی بەشی یەکەم
                  <ArrowLeft size={16} />
                </button>
              )}
            </div>
          )}

          {/* Questions List */}
          <div className="grid-2">
            {READINESS_QUIZ.map((q, idx) => {
              const picked = answers[q.id];
              const isAnswered = picked !== undefined;
              const isRight = picked === q.correctIndex;

              return (
                <div key={q.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="pill pill-blue">پرسیاری {idx + 1} — {q.tag}</span>
                    {isAnswered && (
                      <span className={`pill ${isRight ? 'pill-emerald' : 'pill-rose'}`}>
                        {isRight ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                        {isRight ? 'ڕاستە!' : 'هەڵەیە'}
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.75 }}>
                    <MathText text={q.question} />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {q.options.map((opt, optIdx) => {
                      let borderColor = 'var(--border)';
                      let bg = 'var(--bg-input)';
                      if (isAnswered) {
                        if (optIdx === q.correctIndex) {
                          borderColor = 'var(--accent-emerald)';
                          bg = 'rgba(52, 211, 153, 0.14)';
                        } else if (optIdx === picked) {
                          borderColor = 'var(--accent-rose)';
                          bg = 'rgba(251, 113, 133, 0.14)';
                        }
                      }
                      return (
                        <button
                          key={optIdx}
                          disabled={isAnswered}
                          onClick={() => handleSelectQuizOption(q, optIdx)}
                          style={{
                            textAlign: 'right',
                            padding: '9px 12px',
                            borderRadius: 10,
                            border: `1.5px solid ${borderColor}`,
                            background: bg,
                            fontSize: 13.5,
                            fontWeight: 600,
                            transition: 'all 0.14s ease',
                          }}
                        >
                          <MathText text={opt} />
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div className="callout callout-emerald" style={{ margin: '4px 0 0', padding: '8px 12px', fontSize: 13 }}>
                      <MathText text={q.explanation} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
