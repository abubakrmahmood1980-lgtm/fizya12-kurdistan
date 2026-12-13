import React, { useEffect, useMemo } from 'react';
import katex from 'katex';
import { CHAPTERS, OMITTED_CHAPTERS_NOTE } from '../data/chapters';
import { SELF_STUDY_GUIDES, ALL_CHECKPOINT_QUESTIONS } from '../data/selfStudyGuides';
import { DIAGRAMS_META } from '../data/diagramsMeta';
import { DiagramArt } from '../components/diagrams/DiagramArt';
import { INFOGRAPHICS } from '../data/infographics';
import { EQUIVALENT_UNITS, OFFICIAL_CONSTANTS, SI_PREFIXES } from '../data/units';
import { WIZARI_QUESTIONS } from '../data/wizariQuestions';
import { PREDICTED_2026_2027 } from '../data/predicted2026_2027';
import { FLASHCARDS } from '../data/flashcards';
import { ALL_QUESTIONS, WIZARI_ANALYTICS_2015_2026 } from '../data/questions';
import { MathBlock } from '../components/MathText';
import { ChapterId, DiagramMeta, FlashcardCategory, QuizQuestion } from '../types';

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'];

const FC_CAT_LABELS: Record<FlashcardCategory, string> = {
  diagram: 'وێنەیی',
  definition: 'پێناسە',
  formula: 'یاسا و ڕێژە',
  unit: 'یەکەی هاوتا',
  trap: 'تەڵەی وزاری',
};

const FC_CAT_COLORS: Record<FlashcardCategory, string> = {
  diagram: '#0284c7',
  definition: '#4f46e5',
  formula: '#059669',
  unit: '#d97706',
  trap: '#e11d48',
};

const CHAPTER_DARK_HEADER: Record<ChapterId, string> = {
  1: 'linear-gradient(135deg, #0369a1, #0284c7)',
  2: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
  3: 'linear-gradient(135deg, #047857, #059669)',
  4: 'linear-gradient(135deg, #c2410c, #ea580c)',
  5: 'linear-gradient(135deg, #be185d, #db2777)',
  6: 'linear-gradient(135deg, #b45309, #d97706)',
  7: 'linear-gradient(135deg, #0f766e, #0d9488)',
};

const UNIT_CONVERSION_CHEAT = [
  { cat: 'گۆشە (بەشی ١)', rule: '$1\\text{ rev} = 360^\\circ = 2\\pi\\text{ rad}$', formula: '$\\theta(\\text{rad}) = \\theta^\\circ \\times \\frac{\\pi}{180}$' },
  { cat: 'گۆشەخێرایی (بەشی ١)', rule: '$\\text{rpm} \\to \\text{rad/s}$', formula: '$\\omega = \\text{rpm} \\times \\frac{2\\pi}{60}$' },
  { cat: 'درێژی (هەموو بەشەکان)', rule: '$\\text{cm} \\to \\text{m} \\;(\\times 10^{-2})$ ، $\\text{mm} \\to \\text{m} \\;(\\times 10^{-3})$', formula: '$1\\text{ nm} = 10^{-9}\\text{ m}$' },
  { cat: 'ڕووبەر (بەشی ٥ و ٦)', rule: 'تەڵەی دووجا: $1\\text{ cm}^2 = 10^{-4}\\text{ m}^2$', formula: '$1\\text{ mm}^2 = 10^{-6}\\text{ m}^2$' },
  { cat: 'خێرایی (بەشی ١ و ٤)', rule: '$\\text{km/h} \\to \\text{m/s}$', formula: '$v(\\text{m/s}) = \\frac{v(\\text{km/h})}{3.6}$' },
  { cat: 'بواری موگناتیسی (بەشی ٥ و ٦)', rule: '$1\\text{ mT} = 10^{-3}\\text{ T}$', formula: '$1\\;\\mu\\text{T} = 10^{-6}\\text{ T}$' },
  { cat: 'بارگەگری (بەشی ٦)', rule: '$1\\;\\mu\\text{F} = 10^{-6}\\text{ F}$', formula: '$1\\text{ nF} = 10^{-9}\\text{ F},\\; 1\\text{ pF} = 10^{-12}\\text{ F}$' },
  { cat: 'لەرەلەر و بارستایی', rule: '$1\\text{ kHz} = 10^{3}\\text{ Hz},\\; 1\\text{ MHz} = 10^{6}\\text{ Hz}$', formula: '$1\\text{ g} = 10^{-3}\\text{ kg}$' },
];

const TRIG_ROWS = [
  { deg: '0^\\circ', rad: '0', sin: '0', cos: '1', tan: '0', note: 'هاوتەریب' },
  { deg: '30^\\circ', rad: '\\frac{\\pi}{6}', sin: '\\frac{1}{2} = 0.5', cos: '\\frac{\\sqrt{3}}{2} \\approx 0.866', tan: '\\frac{1}{\\sqrt{3}} \\approx 0.577', note: 'زۆر باو لە زەبر و لۆرێنتز' },
  { deg: '37^\\circ', rad: '0.646', sin: '\\frac{3}{5} = 0.6', cos: '\\frac{4}{5} = 0.8', tan: '\\frac{3}{4} = 0.75', note: 'سێگۆشەی ٣-٤-٥' },
  { deg: '45^\\circ', rad: '\\frac{\\pi}{4}', sin: '\\frac{\\sqrt{2}}{2} \\approx 0.707', cos: '\\frac{\\sqrt{2}}{2} \\approx 0.707', tan: '1', note: 'سین و کۆسین یەکسانن' },
  { deg: '53^\\circ', rad: '0.925', sin: '\\frac{4}{5} = 0.8', cos: '\\frac{3}{5} = 0.6', tan: '\\frac{4}{3} \\approx 1.33', note: 'تەواوکەری ٣٧°' },
  { deg: '60^\\circ', rad: '\\frac{\\pi}{3}', sin: '\\frac{\\sqrt{3}}{2} \\approx 0.866', cos: '\\frac{1}{2} = 0.5', tan: '\\sqrt{3} \\approx 1.732', note: 'زۆر باو لە لێشاو و RLC' },
  { deg: '90^\\circ', rad: '\\frac{\\pi}{2}', sin: '1', cos: '0', tan: '\\infty', note: 'ستوونی (گەورەترین $\\sin$)' },
];

const FORMULA_REARRANGE_EXAMPLES = [
  {
    title: '١. سێگۆشەی هاوکێشەی سێ-گۆڕاوی',
    latex: 'v = f\\lambda \\;\\Rightarrow\\; f = \\frac{v}{\\lambda}, \\quad \\lambda = \\frac{v}{f}',
    tip: 'ئەگەر دوو بڕ لە لایەک لێکدرابن، بۆ گواستنەوەی هەریەکەیان دەچێتە ژێرەوەی لای بەرامبەر.',
  },
  {
    title: '٢. دەرهێنانی بڕێک لەژێر ڕەگدا (پەندۆڵ و سپرینگ)',
    latex: 'T = 2\\pi\\sqrt{\\frac{L}{g}} \\;\\Rightarrow\\; T^2 = 4\\pi^2\\frac{L}{g} \\;\\Rightarrow\\; L = \\frac{g T^2}{4\\pi^2}',
    tip: 'سەرەتا هەردوو لای هاوکێشەکە دووجا بکە تا ڕەگەکە لابچێت، پاشان بڕەکە بە تەنها دەربهێنە.',
  },
  {
    title: '٣. دەرهێنانی دووجای دووری (کێشکردنی گشتی)',
    latex: 'F_g = G\\frac{m_1 m_2}{r^2} \\;\\Rightarrow\\; r^2 = \\frac{G m_1 m_2}{F_g} \\;\\Rightarrow\\; r = \\sqrt{\\frac{G m_1 m_2}{F_g}}',
    tip: 'کاتێک نەزانراوەکە لە ژێرەوەی کەرتدایە ($r^2$)، جێگەی لەگەڵ لای بەرامبەر ($F_g$) بگۆڕەرەوە.',
  },
  {
    title: '٤. دەرهێنانی بڕێک لە فیساگۆرسدا (تاودان و سوڕی RLC)',
    latex: 'Z = \\sqrt{R^2 + (X_L - X_C)^2} \\;\\Rightarrow\\; |X_L - X_C| = \\sqrt{Z^2 - R^2}',
    tip: 'هەرگیز نەنووسیت $Z = R + (X_L - X_C)$! دەبێت دووجایان لێدەربکەیت و پاشان ڕەگ وەربگریت.',
  },
];

const RIGHT_HAND_RULES = [
  {
    num: 'یاسای ١ (بەشی ٢)',
    title: 'ئاراستەی زەبر و گۆشەخێرایی ($\\vec{\\tau}, \\vec{\\omega}$)',
    fingers: 'پەنجەکانی دەستی ڕاست بە ئاراستەی خولانەوەی تەنەکە بچەمێنەرەوە.',
    thumb: 'پەنجەگەورە ئاراستەی $\\vec{\\omega}$ یان $\\vec{\\tau}$ نیشان دەدات (بۆ دەرەوە $+\\text{CCW}$، بۆ ناوەوە $-\\text{CW}$).',
    color: '#4f46e5',
  },
  {
    num: 'یاسای ٢ (بەشی ٥-٢)',
    title: 'بواری موگناتیسی تەل و کۆیل ($\\vec{B}$)',
    fingers: 'بۆ تەلی ڕاست: پەنجەگەورە $= I$ و پەنجە چەماوەکان $= \\vec{B}$. بۆ کۆیلی لوولپێچ: پەنجەکان $= I$ و پەنجەگەورە $= $ جەمسەری باکوور ($N$).',
    thumb: 'بە ئاسانی جەمسەری $N$ی کۆیل و نیشانەی $\\otimes$ (ناوەوە) و $\\odot$ (دەرەوە) دیاری دەکات.',
    color: '#db2777',
  },
  {
    num: 'یاسای ٣ (بەشی ٥-٣ و ٦-١)',
    title: 'هێزی موگناتیسی لۆرێنتز ($\\vec{F}_m$)',
    fingers: 'پەنجەگەورە لەگەڵ خێرایی $\\vec{v}$ (یان تەزوو $I$)، چوار پەنجە درێژکراوەکە لەگەڵ بواری موگناتیسی $\\vec{B}$.',
    thumb: 'ناولەپ ئاراستەی هێز بۆ بارگەی پۆزەتیڤ ($+$) و تەل، و پشتەدەست بۆ بارگەی نێگەتیڤ ($-$)!',
    color: '#d97706',
  },
];

const MATH_READINESS_QS: {
  id: string;
  tag: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}[] = [
  {
    id: 'mf-1',
    tag: 'گۆڕینی ڕووبەر',
    question: 'ڕووبەری کۆیلێک یەکسانە بە $25\\text{ cm}^2$. بە یەکەی پێوانەیی مەتر چوارگۆشە ($\\text{m}^2$) چەندە؟',
    options: ['$0.25\\text{ m}^2$', '$2.5 \\times 10^{-3}\\text{ m}^2$', '$2.5 \\times 10^{-2}\\text{ m}^2$', '$2.5 \\times 10^{-5}\\text{ m}^2$'],
    correctIndex: 1,
    explanation: 'چونکە $1\\text{ cm}^2 = 10^{-4}\\text{ m}^2$: $25 \\times 10^{-4} = 2.5 \\times 10^{-3}\\text{ m}^2$.',
  },
  {
    id: 'mf-2',
    tag: 'گۆشەخێرایی',
    question: 'پەپکەیەک بە خێرایی $120\\text{ rpm}$ دەسووڕێتەوە. گۆشەخێراییەکەی بە $\\text{rad/s}$ چەندە؟',
    options: ['$2\\pi\\text{ rad/s}$', '$120\\pi\\text{ rad/s}$', '$4\\pi\\text{ rad/s}$', '$60\\pi\\text{ rad/s}$'],
    correctIndex: 2,
    explanation: '$\\omega = 120 \\times \\frac{2\\pi}{60} = 4\\pi\\text{ rad/s}$.',
  },
  {
    id: 'mf-3',
    tag: 'پێشگری SI',
    question: 'درێژی شەپۆلی تیشکی لەیزەرێک $500\\text{ nm}$ە. بە مەتر ($\\text{m}$) یەکسانە بە چەند؟',
    options: ['$5 \\times 10^{-7}\\text{ m}$', '$5 \\times 10^{-9}\\text{ m}$', '$5 \\times 10^{-6}\\text{ m}$', '$5 \\times 10^{-5}\\text{ m}$'],
    correctIndex: 0,
    explanation: '$500\\text{ nm} = 500 \\times 10^{-9} = 5 \\times 10^{-7}\\text{ m}$.',
  },
  {
    id: 'mf-4',
    tag: 'توانای ١٠',
    question: 'ئەنجامی دابەشکردنی $\\frac{4 \\times 10^{-7}}{2 \\times 10^{-2}}$ بەبێ ژمێریار چەندە؟',
    options: ['$2 \\times 10^{-9}$', '$2 \\times 10^{5}$', '$8 \\times 10^{-5}$', '$2 \\times 10^{-5}$'],
    correctIndex: 3,
    explanation: '$\\frac{4}{2} = 2$ و تواناکان: $-7 - (-2) = -5 \\implies 2 \\times 10^{-5}$.',
  },
  {
    id: 'mf-5',
    tag: 'سێگۆشەزانی',
    question: 'لە سێگۆشەی بەناوبانگی $(3, 4, 5)$دا، بەهاکانی $\\sin 37^\\circ$ و $\\cos 37^\\circ$ کامانەن؟',
    options: [
      '$\\sin 37^\\circ = 0.8,\\; \\cos 37^\\circ = 0.6$',
      '$\\sin 37^\\circ = 0.6,\\; \\cos 37^\\circ = 0.8$',
      '$\\sin 37^\\circ = 0.5,\\; \\cos 37^\\circ = 0.866$',
      '$\\sin 37^\\circ = 0.707,\\; \\cos 37^\\circ = 0.707$',
    ],
    correctIndex: 1,
    explanation: 'گۆشەی $37^\\circ$ بەرامبەر لای $3$ە: $\\sin 37^\\circ = 3/5 = 0.6$ و $\\cos 37^\\circ = 4/5 = 0.8$.',
  },
  {
    id: 'mf-6',
    tag: 'گۆڕینی هاوکێشە',
    question: 'لە یاسای پەندۆڵ $T = 2\\pi\\sqrt{\\frac{L}{g}}$دا، ئەگەر $L$ بە تەنها دەربهێنین کامەیە؟',
    options: ['$L = \\frac{T g}{2\\pi}$', '$L = \\frac{4\\pi^2 g}{T^2}$', '$L = \\frac{g T^2}{4\\pi^2}$', '$L = \\frac{T^2}{4\\pi^2 g}$'],
    correctIndex: 2,
    explanation: 'هەردوو لا دووجا دەکەین: $T^2 = 4\\pi^2\\frac{L}{g} \\implies L = \\frac{g T^2}{4\\pi^2}$.',
  },
  {
    id: 'mf-7',
    tag: 'ئاڕاستەدارەکان',
    question: 'دوو ئاڕاستەداری ستوون لەسەر یەکتر ($90^\\circ$) بڕەکانیان $6\\text{ N}$ و $8\\text{ N}$ە. بەرەنجامەکەیان چەندە؟',
    options: ['$10\\text{ N}$', '$14\\text{ N}$', '$2\\text{ N}$', '$48\\text{ N}$'],
    correctIndex: 0,
    explanation: 'بە فیساگۆرس: $R = \\sqrt{6^2 + 8^2} = \\sqrt{36 + 64} = 10\\text{ N}$.',
  },
  {
    id: 'mf-8',
    tag: 'یاسای دەستی ڕاست',
    question: 'لە یاسای دەستی ڕاستی سێیەمدا (هێزی لۆرێنتز)، بۆ بارگەی نێگەتیڤ ($-$) کام لای دەستی ڕاست ئاراستەی هێز نیشان دەدات؟',
    options: ['پەنجەگەورە', 'ناولەپی دەستی ڕاست', 'چوار پەنجە درێژکراوەکە', 'پشتەدەستی ڕاست (پێچەوانەی ناولەپ)'],
    correctIndex: 3,
    explanation: 'پەنجەگەورە $= \\vec{v}$، پەنجەکان $= \\vec{B}$، ناولەپ $= \\vec{F}_m$ بۆ بارگەی $+$ و پشتەدەست بۆ بارگەی $-$!',
  },
];

function renderMathSegments(chunk: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const mathRegex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let idx = 0;

  while ((m = mathRegex.exec(chunk)) !== null) {
    if (m.index > last) {
      const plain = chunk.slice(last, m.index).replace(/\*\*/g, '');
      if (plain) out.push(<React.Fragment key={`${keyPrefix}-t-${idx++}`}>{plain}</React.Fragment>);
    }
    const raw = m[0];
    const isDisplay = raw.startsWith('$$') && raw.endsWith('$$');
    const latex = (isDisplay ? raw.slice(2, -2) : raw.slice(1, -1)).trim();
    const html = katex.renderToString(latex, {
      displayMode: isDisplay,
      throwOnError: false,
      strict: 'ignore',
    });
    if (isDisplay) {
      out.push(
        <div
          key={`${keyPrefix}-d-${idx++}`}
          dir="ltr"
          className="math-display-box"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else {
      out.push(
        <span
          key={`${keyPrefix}-m-${idx++}`}
          dir="ltr"
          className="math-inline"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }
    last = mathRegex.lastIndex;
  }

  if (last < chunk.length) {
    const tail = chunk.slice(last).replace(/\*\*/g, '');
    if (tail) out.push(<React.Fragment key={`${keyPrefix}-t-${idx++}`}>{tail}</React.Fragment>);
  }
  return out;
}

/**
 * Renders Kurdish prose with outer **bold** spans (even when wrapping $...$ math!)
 * and inner inline $...$ / display $$...$$ KaTeX math. Guarantees 0 raw '**'.
 */
const RichText: React.FC<{ text: string; className?: string }> = ({ text, className = '' }) => {
  const nodes = useMemo(() => {
    if (!text) return null;
    const out: React.ReactNode[] = [];
    const boldRegex = /\*\*([\s\S]+?)\*\*/g;
    let last = 0;
    let bm: RegExpExecArray | null;
    let idx = 0;

    while ((bm = boldRegex.exec(text)) !== null) {
      if (bm.index > last) {
        out.push(...renderMathSegments(text.slice(last, bm.index), `p${idx++}`));
      }
      out.push(
        <strong key={`b-${idx++}`}>
          {renderMathSegments(bm[1], `bi${idx}`)}
        </strong>
      );
      last = boldRegex.lastIndex;
    }

    if (last < text.length) {
      out.push(...renderMathSegments(text.slice(last), `p${idx++}`));
    }
    return out;
  }, [text]);

  return <span className={className}>{nodes}</span>;
};

const DiagramBlock: React.FC<{ diagram: DiagramMeta }> = ({ diagram }) => {
  return (
    <div className="diagram-card" data-book-diagram={diagram.id}>
      <div className="q-header" style={{ marginBottom: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="pill-sm pill-sky">{diagram.figureNumber}</span>
          <strong style={{ fontSize: '9.8pt' }}>
            <RichText text={diagram.title} />
          </strong>
        </div>
        <span className="pill-sm pill-indigo">کەرتی {diagram.sectionId}</span>
      </div>

      <div style={{ fontSize: '8.7pt', color: '#475569', marginBottom: 4 }}>
        <RichText text={diagram.subtitle} />
      </div>

      <div className="book-diagram-frame">
        <DiagramArt id={diagram.id} />
      </div>

      <div className="callout-box callout-gold" style={{ marginTop: 6, marginBottom: 5, padding: '5px 9px' }}>
        <div className="callout-title" style={{ fontSize: '8.7pt' }}>فۆکەسی وزاری لەسەر ئەم وێنەیە:</div>
        <div style={{ fontSize: '8.7pt' }}>
          <RichText text={diagram.wizariFocus} />
        </div>
      </div>

      <ul className="book-list" style={{ marginBottom: 6 }}>
        {diagram.keyTakeaways.map((kt, idx) => (
          <li key={idx}>
            <RichText text={kt} />
          </li>
        ))}
      </ul>

      {/* Diagram Mini-Quiz */}
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: 7,
          padding: '6px 9px',
        }}
      >
        <div style={{ fontSize: '8.7pt', fontWeight: 800, color: '#0369a1', marginBottom: 3 }}>
          پرسیاری خێرای وێنە: <RichText text={diagram.quizQuestion.prompt} />
        </div>
        <div className="opt-grid" style={{ marginBottom: 4 }}>
          {diagram.quizQuestion.options.map((opt, oi) => {
            const isCorrect = oi === diagram.quizQuestion.correctIndex;
            return (
              <div key={oi} className={`opt-item ${isCorrect ? 'correct' : ''}`}>
                <span className="opt-letter">{OPTION_LETTERS[oi]}</span>
                <span>
                  <RichText text={opt} />
                </span>
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: '8.5pt', color: '#065f46' }}>
          <strong>شیکاری: </strong>
          <RichText text={diagram.quizQuestion.explanation} />
        </div>
      </div>
    </div>
  );
};

const QuestionPrintCard: React.FC<{
  q: QuizQuestion;
  indexNumber: number;
  showPredictionMeta?: boolean;
}> = ({ q, indexNumber, showPredictionMeta = false }) => {
  return (
    <div
      className="question-card"
      data-book-question={showPredictionMeta ? 'predicted' : 'wizari'}
    >
      <div className="q-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <span className="q-num">{indexNumber}</span>
          <span className={`pill-sm ${showPredictionMeta ? 'pill-gold' : 'pill-sky'}`}>
            {q.yearTag}
          </span>
          <span className="pill-sm">کەرتی {q.sectionId}</span>
          <span
            className={`pill-sm ${
              q.difficulty === 'سەخت'
                ? 'pill-rose'
                : q.difficulty === 'مامناوەند'
                  ? 'pill-indigo'
                  : 'pill-emerald'
            }`}
          >
            {q.difficulty}
          </span>
        </div>
        {showPredictionMeta && q.predictionProbability && (
          <span className="pill-sm pill-rose">
            ئەگەری هاتنەوە: <span className="ltr-inline">{q.predictionProbability}%</span>
          </span>
        )}
      </div>

      <div className="q-text">
        <RichText text={q.question} />
      </div>

      {q.questionLatex && <MathBlock latex={q.questionLatex} display />}

      {q.diagramId && (
        <div className="book-diagram-frame compact">
          <DiagramArt id={q.diagramId} />
        </div>
      )}

      <div className="opt-grid">
        {q.options.map((opt, oi) => {
          const isCorrect = oi === q.correctIndex;
          return (
            <div key={oi} className={`opt-item ${isCorrect ? 'correct' : ''}`}>
              <span className="opt-letter">{OPTION_LETTERS[oi]}</span>
              <span>
                <RichText text={opt} />
              </span>
            </div>
          );
        })}
      </div>

      {showPredictionMeta && q.predictionReason && (
        <div
          style={{
            background: '#fffbeb',
            borderRight: '3px solid #d97706',
            borderRadius: 5,
            padding: '4px 8px',
            marginBottom: 4,
            fontSize: '8.5pt',
            color: '#92400e',
          }}
        >
          <strong>هۆکاری پێشبینی: </strong>
          <RichText text={q.predictionReason} />
        </div>
      )}

      <div className="solution-box">
        <strong style={{ color: '#0369a1' }}>شیکاری هەنگاو بە هەنگاو: </strong>
        {q.solutionSteps.map((st, si) => (
          <div key={si} style={{ marginTop: 2 }}>
            {si + 1}. <RichText text={st} />
          </div>
        ))}
      </div>

      {q.trapWarning && (
        <div className="formula-trap">
          <strong>ئاگاداری تەڵەی وزاری: </strong>
          <RichText text={q.trapWarning} />
        </div>
      )}
    </div>
  );
};

export const PrintBookApp: React.FC = () => {
  useEffect(() => {
    (window as unknown as { __BOOK_READY__?: boolean }).__BOOK_READY__ = true;
  }, []);

  const totalSections = CHAPTERS.reduce((sum, c) => sum + c.sections.length, 0);
  const totalInteractiveQuestions =
    ALL_QUESTIONS.length +
    ALL_CHECKPOINT_QUESTIONS.length +
    DIAGRAMS_META.length +
    MATH_READINESS_QS.length;

  // Map every diagram to the exact section where it should first render, plus any leftover diagrams per chapter
  const chapterDiagramsPlan = useMemo(() => {
    const byId = new Map<string, DiagramMeta>(DIAGRAMS_META.map((d) => [d.id, d]));
    const assigned = new Set<string>();
    const sectionMap: Record<string, DiagramMeta[]> = {};
    const extraPerChapter: Record<number, DiagramMeta[]> = {};

    for (const ch of CHAPTERS) {
      for (const sec of ch.sections) {
        const list: DiagramMeta[] = [];
        for (const dId of sec.relatedDiagrams) {
          const meta = byId.get(dId);
          if (meta && !assigned.has(dId)) {
            assigned.add(dId);
            list.push(meta);
          }
        }
        // Also attach diagrams whose meta.sectionId matches this section if not yet assigned
        for (const d of DIAGRAMS_META) {
          if (d.sectionId === sec.id && !assigned.has(d.id)) {
            assigned.add(d.id);
            list.push(d);
          }
        }
        sectionMap[sec.id] = list;
      }
      extraPerChapter[ch.id] = DIAGRAMS_META.filter(
        (d) => d.chapterId === ch.id && !assigned.has(d.id)
      );
      extraPerChapter[ch.id].forEach((d) => assigned.add(d.id));
    }
    return { sectionMap, extraPerChapter };
  }, []);

  let wizariCounter = 0;

  return (
    <div className="book-root">
      {/* =======================================================
          PAGE 1 — FULL-BLEED COLORFUL FRONT COVER
          ======================================================= */}
      <section className="book-cover">
        <div className="cover-grid-bg" />
        <div className="cover-glow-top" />
        <div className="cover-glow-bottom" />

        <div className="cover-inner">
          <div className="cover-top-bar">
            <span className="cover-edition-pill">
              پڕۆگرامی فەرمی هەرێمی کوردستان • ٢٠٢٦–٢٠٢٧
            </span>
            <span className="cover-badge-offline">
              چاپی تایبەتی ڕەنگاوڕەنگ A4 • خۆفێرکردنی تەواو
            </span>
          </div>

          <div className="cover-title-block">
            <div className="cover-kicker">پۆلی دوازدەیەمی زانستی — فیزیا لە سفرەوە تا ١٠٠</div>
            <h1 className="cover-main-title">
              کتێبی گشتگیری خۆفێرکردنی
              <br />
              فیزیای پۆلی ١٢ی زانستی
            </h1>
            <div className="cover-gold-rule" />
            <p className="cover-subtitle">
              پڕۆگرامی نوێی ٢٠٢٦–٢٠٢٧ • بەشەکانی ١ تا ٧ (تەواو و بێ پێویستی بە مامۆستا و مەلزەمە)
              <br />
              شەرحی مامۆستا لە سفرەوە • هەموو یاسا و وێنە HDکان • ئینفۆگرافیک • شیکاری وزاری و پێشبینی
            </p>
          </div>

          {/* Editorial Vector Physics Illustration */}
          <div className="cover-art-wrap">
            <svg viewBox="0 0 600 185" style={{ width: '100%', height: 'auto' }}>
              <defs>
                <linearGradient id="covGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
                <linearGradient id="covGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#818cf8" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
              </defs>

              {/* Left: Rotational Mechanics & Torque Wheel */}
              <g transform="translate(88, 92)">
                <circle cx="0" cy="0" r="52" fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeDasharray="6 4" />
                <circle cx="0" cy="0" r="34" fill="rgba(56,189,248,0.12)" stroke="#7dd3fc" strokeWidth="1.8" />
                <line x1="-52" y1="0" x2="52" y2="0" stroke="#38bdf8" strokeWidth="1.2" opacity="0.5" />
                <line x1="0" y1="-52" x2="0" y2="52" stroke="#38bdf8" strokeWidth="1.2" opacity="0.5" />
                <path d="M 38 -36 A 52 52 0 0 1 52 0" fill="none" stroke="#fbbf24" strokeWidth="3.5" />
                <circle cx="0" cy="0" r="6" fill="#fbbf24" />
                <text x="0" y="74" textAnchor="middle" fill="#bae6fd" fontSize="12" fontWeight="700">ω • τ • I • L</text>
              </g>

              {/* Center: Harmonic Wave & EM Resonance */}
              <g transform="translate(185, 92)">
                <line x1="0" y1="0" x2="230" y2="0" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 4" />
                <path
                  d="M 0 0 Q 28 -58, 57 0 T 114 0 T 171 0 T 228 0"
                  fill="none"
                  stroke="url(#covGrad1)"
                  strokeWidth="3.5"
                />
                <path
                  d="M 0 0 Q 28 48, 57 0 T 114 0 T 171 0 T 228 0"
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  opacity="0.85"
                />
                <circle cx="57" cy="0" r="4.5" fill="#fbbf24" />
                <circle cx="114" cy="0" r="4.5" fill="#fbbf24" />
                <circle cx="171" cy="0" r="4.5" fill="#fbbf24" />
                <text x="114" y="74" textAnchor="middle" fill="#fde68a" fontSize="12" fontWeight="700">SHM • λ = v/f • RLC • Φ = BA</text>
              </g>

              {/* Right: Laser Diffraction & Interference */}
              <g transform="translate(505, 92)">
                <ellipse cx="0" cy="0" rx="52" ry="20" fill="none" stroke="url(#covGrad2)" strokeWidth="2.2" transform="rotate(-30)" />
                <ellipse cx="0" cy="0" rx="52" ry="20" fill="none" stroke="#34d399" strokeWidth="2.2" transform="rotate(30)" />
                <ellipse cx="0" cy="0" rx="52" ry="20" fill="none" stroke="#fbbf24" strokeWidth="2" transform="rotate(90)" />
                <circle cx="0" cy="0" r="8" fill="#fbbf24" />
                <circle cx="44" cy="-25" r="4" fill="#38bdf8" />
                <circle cx="-44" cy="25" r="4" fill="#34d399" />
                <text x="0" y="74" textAnchor="middle" fill="#a7f3d0" fontSize="12" fontWeight="700">B • ε • d sinθ = mλ</text>
              </g>
            </svg>
          </div>

          <div>
            {/* 5 Crisp Stat Pills */}
            <div className="cover-stats-grid">
              <div className="cover-stat-pill" style={{ borderTopColor: '#38bdf8' }}>
                <div className="cover-stat-num">{totalSections} کەرت</div>
                <div className="cover-stat-lbl">تەواوی بەشی ١–٧</div>
              </div>
              <div className="cover-stat-pill" style={{ borderTopColor: '#fbbf24' }}>
                <div className="cover-stat-num">{DIAGRAMS_META.length} وێنە</div>
                <div className="cover-stat-lbl">سەرلەنوێ کێشراوە HD</div>
              </div>
              <div className="cover-stat-pill" style={{ borderTopColor: '#a78bfa' }}>
                <div className="cover-stat-num">{INFOGRAPHICS.length} نەخشە</div>
                <div className="cover-stat-lbl">ئینفۆگرافیکی هزری</div>
              </div>
              <div className="cover-stat-pill" style={{ borderTopColor: '#34d399' }}>
                <div className="cover-stat-num">{totalInteractiveQuestions} پرسیار</div>
                <div className="cover-stat-lbl">بە شیکاری تەواو</div>
              </div>
              <div className="cover-stat-pill" style={{ borderTopColor: '#fb7185' }}>
                <div className="cover-stat-num">{FLASHCARDS.length} کارت</div>
                <div className="cover-stat-lbl">فلاش کارتی زیرەک</div>
              </div>
            </div>

            <div className="cover-omitted-box">
              ئاگاداری فەرمی پڕۆگرام: بەشەکانی ٨، ٩ و ١٠ تەرک کراون — تەواوی ٥٠ پرسیارەکەی تاقیکردنەوەی وزاری (١٠٠ نمرە) تەنها لە بەشەکانی ١ تا ٧ دێنەوە!
            </div>
          </div>

          <div className="cover-footer">
            <span>چاپی ئەلیکترۆنی و چاپکراوی A4 — کوالیتی ڤێکتەری بەرز</span>
            <span>ساڵی خوێندنی ٢٠٢٦–٢٠٢٧</span>
          </div>
        </div>
      </section>

      {/* =======================================================
          PAGE 2 — FOREWORD, WIZARI WEIGHTS & FULL TABLE OF CONTENTS
          ======================================================= */}
      <section>
        <div
          className="part-banner"
          style={{ background: 'linear-gradient(135deg, #0f172a, #1e3a8a)' }}
        >
          <div className="part-banner-kicker">ڕێبەری سەرکەوتنی قوتابی پۆلی ١٢ی زانستی</div>
          <h1>پێشەکی، شێوازی خۆفێرکردن، قورسایی بەشەکان و پێڕستی گشتی</h1>
          <p>
            ئەم کتێبە بە شێوەیەک داڕێژراوە کە تەنانەت بێ مامۆستا و بێ هیچ مەلزەمەیەک بتوانیت هەموو بەشەکانی ١ تا ٧ لە سفرەوە تا نمرەی ١٠٠ فێر ببیت.
          </p>
        </div>

        {/* 4-Step Zero-to-100 Roadmap */}
        <div className="book-grid-4">
          {[
            { n: '١', t: 'لە سفرەوە تێبگە', d: 'سەرەتا «فیکرەی زێڕین» و «شەرحی مامۆستا» بخوێنەرەوە تا وێنەی گەورە ببینیت.', c: '#0284c7' },
            { n: '٢', t: 'یاسا و کلیلە وشە', d: 'جدوەلی کلیلە وشەکان و چۆنییەتی هەڵبژاردنی یاسا بکە نەخشەی شیکارت.', c: '#4f46e5' },
            { n: '٣', t: 'وێنە HD و نموونە', d: 'وێنە سەرلەنوێ کێشراوەکان و نموونەکان و «بۆچی و چۆن»ی کتێب بخوێنەوە.', c: '#059669' },
            { n: '٤', t: 'پشکنین و وزاری', d: 'پشکنینی هەر کەرتێک، ١٥٠ پرسیاری وزاری و ٥٠ پێشبینی ٢٠٢٦–٢٠٢٧ شیکار بکە!', c: '#d97706' },
          ].map((st) => (
            <div key={st.n} className="book-card" style={{ borderTop: `3px solid ${st.c}`, padding: '7px 9px' }}>
              <div style={{ fontWeight: 800, color: st.c, fontSize: '9.2pt', marginBottom: 2 }}>
                هەنگاوی {st.n}: {st.t}
              </div>
              <div style={{ fontSize: '8.3pt', color: '#334155' }}>{st.d}</div>
            </div>
          ))}
        </div>

        {/* Wizari Weight Chart & Question Types */}
        <div className="book-grid-2">
          <div className="book-card">
            <div className="sub-heading" style={{ marginTop: 0, fontSize: '9.6pt' }}>
              دابەشبوونی فەرمی نمرەی وزاری (بەشی ١ تا ٧)
            </div>
            {WIZARI_ANALYTICS_2015_2026.chapterWeights.map((w) => (
              <div key={w.ch} className="weight-bar-row">
                <span style={{ fontWeight: 700, fontSize: '8.3pt' }}>{w.name}</span>
                <div className="weight-bar-track">
                  <div
                    className="weight-bar-fill"
                    style={{ width: `${Math.min(100, w.pct * 4)}%`, background: w.color }}
                  />
                </div>
                <span style={{ fontSize: '8pt', fontWeight: 700, textAlign: 'left', color: '#334155' }}>
                  {w.marks} ({w.pct}%)
                </span>
              </div>
            ))}
          </div>

          <div className="book-card">
            <div className="sub-heading" style={{ marginTop: 0, fontSize: '9.6pt' }}>
              جۆری پرسیارەکان و ئاڕاستەکانی ٢٠٢٦–٢٠٢٧
            </div>
            <div style={{ display: 'flex', gap: 4, marginBottom: 7, flexWrap: 'wrap' }}>
              {WIZARI_ANALYTICS_2015_2026.questionTypeSplit.map((qt, i) => (
                <span
                  key={i}
                  className="pill-sm"
                  style={{ background: `${qt.color}22`, color: '#0f172a', border: `1px solid ${qt.color}` }}
                >
                  {qt.label}: <span className="ltr-inline">{qt.pct}%</span>
                </span>
              ))}
            </div>
            <ul className="book-list">
              {WIZARI_ANALYTICS_2015_2026.topTrends2026_2027.map((tr, i) => (
                <li key={i} style={{ fontSize: '8.3pt' }}>
                  <RichText text={tr} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Full Structured Table of Contents */}
        <div className="sub-heading" style={{ marginTop: 8 }}>
          پێڕستی گشتیی کتێب (هەموو بەش و کەرتەکان)
        </div>

        <div className="toc-grid">
          <div className="toc-card" style={{ borderRight: '4px solid #0284c7' }}>
            <div className="toc-card-title">
              <span>بەشی سفرەم (Part 0): بنەماکانی بیرکاری و یەکەکان</span>
              <span className="pill-sm pill-sky">سفر ← ١٠٠</span>
            </div>
            <ul className="toc-sec-list">
              <li><span>پێشگرەکانی SI و خشتەی گۆڕینی یەکەکان</span><span>بنەمای گشتی</span></li>
              <li><span>خشتەی سێگۆشەزانی، فیڵەکانی بێ ژمێریار و گۆڕینی هاوکێشە</span><span>تەکنیکی خێرا</span></li>
              <li><span>ئاڕاستەدارەکان، ٣ یاساکەی دەستی ڕاست و ٨ پرسیاری ئامادەیی</span><span>٨ پرسیار</span></li>
            </ul>
          </div>

          {CHAPTERS.map((ch) => (
            <div key={ch.id} className="toc-card" style={{ borderRight: `4px solid ${ch.color}` }}>
              <div className="toc-card-title">
                <span>
                  {ch.numberLabel}: {ch.title}
                </span>
                <span className="pill-sm pill-gold">{ch.wizariWeightPercent}% وزاری</span>
              </div>
              <ul className="toc-sec-list">
                {ch.sections.map((sec) => (
                  <li key={sec.id}>
                    <span>{sec.title}</span>
                    <span>{sec.pages}</span>
                  </li>
                ))}
                <li>
                  <span style={{ fontWeight: 700, color: '#0369a1' }}>
                    ئینفۆگرافیک + پۆختەی زێڕینی {ch.numberLabel}
                  </span>
                  <span>{ch.wizariAvgQuestions}</span>
                </li>
              </ul>
            </div>
          ))}

          <div className="toc-card" style={{ borderRight: '4px solid #0f172a', gridColumn: '1 / -1' }}>
            <div className="toc-card-title">
              <span>بەشەکانی پاشکۆ، بانکی وزاری، تاقیکردنەوەی پێشبینی و فلاش کارتەکان (بەشەکانی ٨ تا ١١)</span>
              <span className="pill-sm pill-emerald">٣٦٠ بڕگەی ڕاهێنان</span>
            </div>
            <div className="book-grid-4" style={{ marginBottom: 0, marginTop: 4 }}>
              <div style={{ fontSize: '8.4pt' }}>
                <strong>بەشی ٨:</strong> هەموو یەکە هاوتاکانی SI و نەگۆڕە فیزیاییەکان ({EQUIVALENT_UNITS.length} بڕ)
              </div>
              <div style={{ fontSize: '8.4pt' }}>
                <strong>بەشی ٩:</strong> بانکی تەواوی {WIZARI_QUESTIONS.length} پرسیاری وزاری (٢٠١٢–٢٠٢٦)
              </div>
              <div style={{ fontSize: '8.4pt' }}>
                <strong>بەشی ١٠:</strong> تاقیکردنەوەی پێشبینیکراوی ٢٠٢٦–٢٠٢٧ ({PREDICTED_2026_2027.length} پرسیار — ١٠٠ نمرە)
              </div>
              <div style={{ fontSize: '8.4pt' }}>
                <strong>بەشی ١١:</strong> پێداچوونەوەی خێرای {FLASHCARDS.length} فلاش کارتە زیرەکەکە
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =======================================================
          PART 0 — MATH FOUNDATIONS & UNIT CONVERSIONS (ZERO TO PHYSICS)
          ======================================================= */}
      <section className="page-break-before">
        <div
          className="part-banner"
          style={{ background: 'linear-gradient(135deg, #0369a1, #4f46e5)' }}
        >
          <div className="part-banner-kicker">بەشی سفرەم (Part 0) — پێش دەستپێکردنی بەشی یەکەم</div>
          <h1>لە سفرەوە بۆ فیزیا: بنەماکانی بیرکاری، گۆڕینی یەکەکان و دەستی ڕاست</h1>
          <p>
            هەموو ئەو گۆڕینی یەکانە، خشتەی سێگۆشەزانی، فێڵەکانی بێ ژمێریار و ٣ یاساکەی دەستی ڕاست کە لە تەواوی بەشەکانی ١ تا ٧ پێویستت پێیان دەبێت.
          </p>
        </div>

        {/* SI Prefixes & Unit Conversions */}
        <div className="book-grid-2">
          <div>
            <div className="sub-heading" style={{ marginTop: 0 }}>
              ١. پێشگرە پێوانەییەکانی سیستەمی جیهانی (SI Prefixes)
            </div>
            <table className="book-table">
              <thead>
                <tr>
                  <th>پێشگر</th>
                  <th>هێما</th>
                  <th>بەها (توانای ١٠)</th>
                </tr>
              </thead>
              <tbody>
                {SI_PREFIXES.map((p, idx) => (
                  <tr key={idx}>
                    <td>{p.name}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700 }}>
                      <MathBlock latex={p.symbol} />
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <MathBlock latex={p.power} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div className="sub-heading" style={{ marginTop: 0 }}>
              ٢. گرنگترین گۆڕینەکانی یەکە لە فیزیای پۆلی ١٢
            </div>
            <table className="book-table">
              <thead>
                <tr>
                  <th>بڕ و بەش</th>
                  <th>یاسای گۆڕین</th>
                </tr>
              </thead>
              <tbody>
                {UNIT_CONVERSION_CHEAT.map((u, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 700 }}>{u.cat}</td>
                    <td>
                      <div><RichText text={u.rule} /></div>
                      <div><RichText text={u.formula} /></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Trig Table + Mental Math + 3-4-5 SVG */}
        <div className="sub-heading">
          ٣. خشتەی گۆشە گرنگەکان و فێڵەکانی بیرکاری بێ ژمێریار (وزاری)
        </div>

        <div className="book-grid-2">
          <table className="book-table" style={{ marginBottom: 0 }}>
            <thead>
              <tr>
                <th>گۆشە</th>
                <th>ڕادیەن</th>
                <th><span className="ltr-inline">sin</span></th>
                <th><span className="ltr-inline">cos</span></th>
                <th><span className="ltr-inline">tan</span></th>
              </tr>
            </thead>
            <tbody>
              {TRIG_ROWS.map((r, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 700 }}><MathBlock latex={r.deg} /></td>
                  <td><MathBlock latex={r.rad} /></td>
                  <td><MathBlock latex={r.sin} /></td>
                  <td><MathBlock latex={r.cos} /></td>
                  <td><MathBlock latex={r.tan} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div className="callout-box callout-gold" style={{ marginBottom: 0 }}>
              <div className="callout-title">فێڵەکانی حیساباتی خێرا بێ ژمێریار:</div>
              <ul className="book-list">
                <li>
                  <RichText text={'بەها نەگۆڕە خێراکان: $\\pi \\approx 3.14$ ، $2\\pi \\approx 6.28$ ، $\\pi^2 \\approx 9.87 \\approx 10$ ، $\\sqrt{2} \\approx 1.414$ ، $\\sqrt{3} \\approx 1.732$.'} />
                </li>
                <li>
                  <RichText text={'لێکدانی تواناکانی ١٠: $10^a \\times 10^b = 10^{a+b}$ | دابەشکردن: $\\frac{10^a}{10^b} = 10^{a-b}$ | ڕەگ: $\\sqrt{10^{2n}} = 10^n$.'} />
                </li>
                <li>
                  <RichText text={'لە کەرتدا ئەگەر $\\pi$ لە سەرەوە و خوارەوە هەبوو، یەکسەر بیکوژێنەرەوە!'} />
                </li>
              </ul>
            </div>

            <div className="book-card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 135, flexShrink: 0, background: '#0b1324', borderRadius: 8, padding: 5 }}>
                <svg viewBox="0 0 160 115" style={{ width: '100%', height: 'auto' }}>
                  <polygon points="22,95 138,95 138,24" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" strokeWidth="2.5" />
                  <rect x="126" y="83" width="12" height="12" fill="none" stroke="#fbbf24" strokeWidth="1.8" />
                  <text x="80" y="109" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="700">4</text>
                  <text x="148" y="63" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="700">3</text>
                  <text x="72" y="52" textAnchor="middle" fill="#fbbf24" fontSize="14" fontWeight="800">5</text>
                  <text x="48" y="88" fill="#34d399" fontSize="12" fontWeight="700">37°</text>
                  <text x="116" y="45" fill="#f472b6" fontSize="12" fontWeight="700">53°</text>
                </svg>
              </div>
              <div style={{ fontSize: '8.7pt' }}>
                <strong style={{ color: '#0369a1' }}>سێگۆشە زێڕینەکانی وزاری:</strong>
                <div style={{ marginTop: 3 }}>
                  <RichText text={'سێگۆشەی $(3, 4, 5)$ و هاوچەشنەکانی $(6, 8, 10)$ و $(30, 40, 50)$ زۆرترین بەکارهێنانیان هەیە لە دۆزینەوەی $a_{\\text{total}}$ و ڕێگری گشتی $Z$!'} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Formula Rearranging Guide */}
        <div className="sub-heading">٤. چۆن هاوکێشەی فیزیایی بگۆڕیت بۆ دۆزینەوەی نەزانراو؟</div>
        <div className="book-grid-2">
          {FORMULA_REARRANGE_EXAMPLES.map((ex, i) => (
            <div key={i} className="formula-box">
              <div className="formula-name">{ex.title}</div>
              <MathBlock latex={ex.latex} display />
              <div style={{ fontSize: '8.4pt', color: '#334155' }}>
                <RichText text={ex.tip} />
              </div>
            </div>
          ))}
        </div>

        {/* Vectors & All 3 Right-Hand Rules */}
        <div className="sub-heading">٥. یاساکانی ئاڕاستەدارەکان و ٣ یاساکەی دەستی ڕاست</div>
        <div className="book-grid-4">
          <div className="book-card">
            <strong style={{ color: '#0369a1', fontSize: '8.8pt' }}>هاوئاراستە (0°)</strong>
            <MathBlock latex={'R = A + B'} display />
          </div>
          <div className="book-card">
            <strong style={{ color: '#e11d48', fontSize: '8.8pt' }}>پێچەوانە (180°)</strong>
            <MathBlock latex={'R = |A - B|'} display />
          </div>
          <div className="book-card">
            <strong style={{ color: '#059669', fontSize: '8.8pt' }}>ستوون (90°)</strong>
            <MathBlock latex={'R = \\sqrt{A^2 + B^2}'} display />
          </div>
          <div className="book-card">
            <strong style={{ color: '#7c3aed', fontSize: '8.8pt' }}>شیکردنەوە بە گۆشە</strong>
            <MathBlock latex={'\\begin{aligned} F_x &= F\\cos\\theta \\\\ F_y &= F\\sin\\theta \\end{aligned}'} display />
          </div>
        </div>

        <div className="book-grid-3">
          {RIGHT_HAND_RULES.map((r, i) => (
            <div key={i} className="book-card" style={{ borderTop: `3px solid ${r.color}` }}>
              <span className="pill-sm" style={{ background: `${r.color}18`, color: r.color, marginBottom: 4 }}>
                {r.num}
              </span>
              <div style={{ fontWeight: 800, fontSize: '9pt', marginBottom: 4 }}>
                <RichText text={r.title} />
              </div>
              <div style={{ fontSize: '8.5pt', color: '#334155', marginBottom: 3 }}>
                <RichText text={r.fingers} />
              </div>
              <div style={{ fontSize: '8.5pt', color: '#0f172a', fontWeight: 700 }}>
                <RichText text={r.thumb} />
              </div>
            </div>
          ))}
        </div>

        {/* 8 Math Readiness Questions + Compact Answer Key */}
        <div className="sub-heading">٦. تاقیکردنەوەی ئامادەیی بیرکاری (٨ پرسیار بە وەڵامی نموونەیی)</div>
        <div className="book-grid-2">
          {MATH_READINESS_QS.map((q, idx) => (
            <div key={q.id} className="checkpoint-card" data-book-question="readiness" style={{ marginBottom: 0 }}>
              <div className="q-header">
                <span className="q-num">{idx + 1}</span>
                <span className="pill-sm pill-indigo">{q.tag}</span>
              </div>
              <div className="q-text" style={{ fontSize: '8.9pt' }}>
                <RichText text={q.question} />
              </div>
              <div className="opt-grid" style={{ marginBottom: 4 }}>
                {q.options.map((opt, oi) => (
                  <div key={oi} className={`opt-item ${oi === q.correctIndex ? 'correct' : ''}`} style={{ fontSize: '8.3pt' }}>
                    <span className="opt-letter">{OPTION_LETTERS[oi]}</span>
                    <RichText text={opt} />
                  </div>
                ))}
              </div>
              <div style={{ fontSize: '8.2pt', color: '#065f46' }}>
                <strong>شیکاری: </strong>
                <RichText text={q.explanation} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =======================================================
          PARTS 1 THROUGH 7 — ALL 7 CHAPTERS (22 SECTIONS, 28 DIAGRAMS, 7 INFOGRAPHICS)
          ======================================================= */}
      {CHAPTERS.map((chapter) => {
        const infographic = INFOGRAPHICS.find((inf) => inf.chapterId === chapter.id);
        const extraDiagrams = chapterDiagramsPlan.extraPerChapter[chapter.id] ?? [];

        return (
          <section key={chapter.id} className="page-break-before" data-book-chapter={chapter.id}>
            {/* Signature Chapter Opener */}
            <div
              className="chapter-opener"
              style={{
                borderTop: `6px solid ${chapter.color}`,
                background: `linear-gradient(135deg, ${chapter.color}14, #f8fafc 55%)`,
              }}
            >
              <div className="chapter-opener-top">
                <span
                  className="chapter-num-badge"
                  style={{ background: CHAPTER_DARK_HEADER[chapter.id] }}
                >
                  {chapter.numberLabel} لە ٧
                </span>
                <div className="chapter-meta-pills">
                  <span className="pill-sm pill-gold">قورسایی وزاری: {chapter.wizariWeightPercent}%</span>
                  <span className="pill-sm pill-sky">{chapter.wizariAvgQuestions}</span>
                  <span className="pill-sm">{chapter.pages}</span>
                </div>
              </div>
              <h1>{chapter.title}</h1>
              <div className="chapter-opener-sub">{chapter.subtitle}</div>
              <div className="chapter-opener-overview">
                <RichText text={chapter.overview} />
              </div>
            </div>

            {/* ALL SECTIONS OF THIS CHAPTER */}
            {chapter.sections.map((section) => {
              const guide = SELF_STUDY_GUIDES[section.id];
              const sectionDiagrams = chapterDiagramsPlan.sectionMap[section.id] ?? [];

              return (
                <div key={section.id} data-book-section={section.id}>
                  {/* Section Banner */}
                  <div
                    className="section-banner"
                    style={{ borderRightColor: chapter.color }}
                  >
                    <h2>{section.title}</h2>
                    <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                      <span className="pill-sm">{section.pages}</span>
                      {guide && (
                        <span className="pill-sm pill-indigo">
                          کاتی خوێندن: ~{guide.studyMinutes} خولەک
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Golden Intuition */}
                  <div className="callout-box callout-emerald">
                    <div className="callout-title">فیکرەی زێڕینی کەرتی {section.id}:</div>
                    <div style={{ fontSize: '9.2pt' }}>
                      <RichText text={section.goldenIntuition} />
                    </div>
                  </div>

                  {/* Personal Tutor Story from Zero */}
                  {guide && (
                    <div className="tutor-story-box">
                      <div className="callout-title" style={{ color: '#3730a3', marginBottom: 4 }}>
                        شەرحی مامۆستا لە سفرەوە (بێ پێویستی بە کتێب و مەلزەمە):
                      </div>
                      {guide.fromZeroStory.split(/\n+/).map((para, pi) => (
                        <p key={pi}>
                          <RichText text={para} />
                        </p>
                      ))}
                    </div>
                  )}

                  {/* Core Concepts in 2-Column Cards */}
                  <div className="sub-heading">چەمکە سەرەکییەکان</div>
                  <div className="book-grid-2">
                    {section.coreConcepts.map((cc, ci) => (
                      <div key={ci} className="book-card">
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: '9.3pt',
                            color: '#0369a1',
                            marginBottom: 4,
                            borderBottom: '1px solid #e2e8f0',
                            paddingBottom: 2,
                          }}
                        >
                          <RichText text={cc.heading} />
                        </div>
                        <ul className="book-list">
                          {cc.points.map((pt, pi) => (
                            <li key={pi}>
                              <RichText text={pt} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  {/* Formulas, Variables & Equivalent Units */}
                  {section.formulas.length > 0 && (
                    <>
                      <div className="sub-heading">یاساکان، گۆڕاوەکان و یەکە هاوتاکان</div>
                      <div className="book-grid-2">
                        {section.formulas.map((f) => (
                          <div key={f.id} className="formula-box">
                            <div className="formula-header">
                              <span className="formula-name"><RichText text={f.name} /></span>
                              <span className="pill-sm pill-sky ltr-inline">{f.unit}</span>
                            </div>
                            <MathBlock latex={f.latex} display />
                            <div style={{ fontSize: '8.5pt', color: '#334155', marginTop: 3 }}>
                              <RichText text={f.variables} />
                            </div>
                            {f.equivalentUnits && f.equivalentUnits.length > 0 && (
                              <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                                <span style={{ fontSize: '8pt', fontWeight: 700, color: '#0369a1' }}>یەکە هاوتاکان:</span>
                                {f.equivalentUnits.map((eu, eui) => (
                                  <span key={eui} className="pill-sm pill-gold">
                                    <MathBlock latex={eu} />
                                  </span>
                                ))}
                              </div>
                            )}
                            {f.proportions && f.proportions.length > 0 && (
                              <ul className="book-list" style={{ marginTop: 4 }}>
                                {f.proportions.map((pr, pri) => (
                                  <li key={pri} style={{ fontSize: '8.4pt' }}>
                                    <RichText text={pr} />
                                  </li>
                                ))}
                              </ul>
                            )}
                            {f.trap && (
                              <div className="formula-trap">
                                <strong>تەڵە: </strong>
                                <RichText text={f.trap} />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Keyword Decoder & How to Choose Formula */}
                  {guide && (
                    <>
                      <div className="sub-heading">کلیلە وشەکانی پرسیار و چۆنییەتی هەڵبژاردنی یاسا</div>
                      <table className="book-table">
                        <thead>
                          <tr>
                            <th style={{ width: '32%' }}>وشەی کلیل لە پرسیاردا</th>
                            <th style={{ width: '32%' }}>واتا و هاوکێشەی ڕاستەوخۆ</th>
                            <th>تێبینی خێرای مامۆستا</th>
                          </tr>
                        </thead>
                        <tbody>
                          {guide.keywordDecoder.map((kw, kwi) => (
                            <tr key={kwi}>
                              <td style={{ fontWeight: 700 }}>
                                <RichText text={kw.phrase} />
                              </td>
                              <td style={{ fontWeight: 700, color: '#0369a1' }}>
                                <RichText text={kw.meaning} />
                              </td>
                              <td>
                                <RichText text={kw.tip} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <div className="callout-box callout-sky">
                        <div className="callout-title">چۆن یاسای ڕاست هەڵبژێریت لە کەرتی {section.id}دا؟</div>
                        <ul className="book-list">
                          {guide.howToChooseFormula.map((rule, ri) => (
                            <li key={ri}>
                              <RichText text={rule} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}

                  {/* Conceptual Why & How Q&A (All 78 Textbook Q&As) */}
                  {guide && guide.whyAndHowQA.length > 0 && (
                    <>
                      <div className="sub-heading">
                        پرسیارە تێگەیشتن و «بۆچی و چۆن؟»ـەکانی کتێب و مەلزەمە
                      </div>
                      <div className="book-grid-2">
                        {guide.whyAndHowQA.map((qa, qi) => (
                          <div key={qi} className="qa-item" style={{ marginBottom: 0 }}>
                            <div className="qa-q">
                              پ{qi + 1}: <RichText text={qa.question} />
                            </div>
                            <div className="qa-a">
                              <RichText text={qa.answer} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Related HD Vector Diagrams for this section */}
                  {sectionDiagrams.length > 0 && (
                    <>
                      <div className="sub-heading">وێنە سەرلەنوێ کێشراوەکانی ئەم کەرتە (HD)</div>
                      {sectionDiagrams.map((d) => (
                        <DiagramBlock key={d.id} diagram={d} />
                      ))}
                    </>
                  )}

                  {/* Worked Examples */}
                  {section.examples.length > 0 && (
                    <>
                      <div className="sub-heading">نموونە شیکارکراوەکان</div>
                      {section.examples.map((ex) => (
                        <div key={ex.id} className="example-card">
                          <div className="q-header" style={{ marginBottom: 4 }}>
                            <strong style={{ color: '#065f46', fontSize: '9.6pt' }}>
                              <RichText text={ex.title} />
                            </strong>
                            {ex.source && <span className="pill-sm pill-emerald">{ex.source}</span>}
                          </div>
                          <div style={{ fontSize: '9.2pt', fontWeight: 700, marginBottom: 5 }}>
                            <RichText text={ex.problem} />
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 5 }}>
                            <span style={{ fontSize: '8.3pt', fontWeight: 700, color: '#475569' }}>دراوەکان:</span>
                            {ex.givens.map((gv, gvi) => (
                              <span key={gvi} className="pill-sm pill-sky">
                                <RichText text={gv} />
                              </span>
                            ))}
                          </div>
                          <div className="solution-box">
                            {ex.steps.map((st, si) => (
                              <div key={si} style={{ marginTop: si === 0 ? 0 : 2 }}>
                                <strong>هەنگاوی {si + 1}: </strong>
                                <RichText text={st} />
                              </div>
                            ))}
                          </div>
                          <div className="example-answer">
                            ئەنجامی کۆتایی: <RichText text={ex.answer} />
                          </div>
                        </div>
                      ))}
                    </>
                  )}

                  {/* Side-by-Side Wizari Traps & Solving Strategy */}
                  <div className="book-grid-2">
                    <div className="callout-box callout-rose" style={{ marginBottom: 0 }}>
                      <div className="callout-title">تەڵە وزارییەکان (وریا بە!)</div>
                      <ul className="book-list">
                        {section.wizariTraps.map((tr, ti) => (
                          <li key={ti}>
                            <RichText text={tr} />
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="callout-box callout-indigo" style={{ marginBottom: 0 }}>
                      <div className="callout-title">ستراتیژی شیکارکردنی خێرا</div>
                      <ul className="book-list">
                        {section.solvingStrategy.map((ss, si) => (
                          <li key={si}>
                            <RichText text={ss} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Science Highlights / Quick Labs */}
                  {section.highlights && section.highlights.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      {section.highlights.map((hl, hi) => (
                        <div key={hi} className="callout-box callout-gold">
                          <div className="callout-title"><RichText text={hl.title} /></div>
                          <div style={{ fontSize: '9pt', marginBottom: 3 }}>
                            <RichText text={hl.summary} />
                          </div>
                          <ul className="book-list">
                            {hl.keyFacts.map((kf, kfi) => (
                              <li key={kfi}>
                                <RichText text={kf} />
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 3-Question Interactive Mastery Checkpoint (66 total) */}
                  {guide && guide.checkpoints.length > 0 && (
                    <>
                      <div className="sub-heading">
                        پشکنینی تێگەیشتنی کەرتی {section.id} (٣ پرسیاری ئاستبەندی)
                      </div>
                      {guide.checkpoints.map((cp, ci) => (
                        <div
                          key={cp.id}
                          className="checkpoint-card"
                          data-book-question="checkpoint"
                        >
                          <div className="q-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span className="q-num">{ci + 1}</span>
                              <span
                                className={`pill-sm ${
                                  cp.difficulty === 'تەڵەی وزاری'
                                    ? 'pill-rose'
                                    : cp.difficulty === 'مامناوەند'
                                      ? 'pill-indigo'
                                      : 'pill-emerald'
                                }`}
                              >
                                {cp.difficulty}
                              </span>
                            </div>
                          </div>

                          <div className="q-text">
                            <RichText text={cp.question} />
                          </div>

                          <div
                            style={{
                              fontSize: '8.2pt',
                              color: '#475569',
                              background: '#fffbeb',
                              borderRight: '2.5px solid #d97706',
                              borderRadius: 5,
                              padding: '3px 7px',
                              marginBottom: 5,
                            }}
                          >
                            <strong>ئاماژەی مامۆستا: </strong>
                            <RichText text={cp.hint} />
                          </div>

                          <div className="opt-grid">
                            {cp.options.map((opt, oi) => (
                              <div key={oi} className={`opt-item ${oi === cp.correctIndex ? 'correct' : ''}`}>
                                <span className="opt-letter">{OPTION_LETTERS[oi]}</span>
                                <RichText text={opt} />
                              </div>
                            ))}
                          </div>

                          <div className="solution-box">
                            <strong style={{ color: '#065f46' }}>وەڵام و شیکاری: </strong>
                            <RichText text={cp.explanation} />
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              );
            })}

            {/* Any Remaining Diagrams belonging to this Chapter */}
            {extraDiagrams.length > 0 && (
              <div>
                <div className="sub-heading">وێنە زیادە گرنگەکانی {chapter.numberLabel} (HD)</div>
                {extraDiagrams.map((d) => (
                  <DiagramBlock key={d.id} diagram={d} />
                ))}
              </div>
            )}

            {/* Chapter Infographic Page */}
            {infographic && (
              <div className="page-break-before" data-book-infographic={chapter.id}>
                <div
                  className="part-banner"
                  style={{ background: CHAPTER_DARK_HEADER[chapter.id] }}
                >
                  <div className="part-banner-kicker">نەخشەی هزری و پێداچوونەوەی خێرای {chapter.numberLabel}</div>
                  <h1 style={{ fontSize: '14.5pt' }}>{infographic.title}</h1>
                  <p>
                    چەمکی ناوەندی: <RichText text={infographic.centralConcept} />
                  </p>
                </div>

                {/* Mind-Map Branches */}
                <div className={infographic.branches.length >= 3 ? 'book-grid-3' : 'book-grid-2'}>
                  {infographic.branches.map((br, bi) => (
                    <div
                      key={bi}
                      className="infographic-branch"
                      style={{ borderTopColor: br.color }}
                    >
                      <div style={{ fontWeight: 800, fontSize: '9.4pt', marginBottom: 4, color: '#0f172a' }}>
                        <RichText text={br.title} />
                      </div>
                      <ul className="book-list">
                        {br.items.map((it, ii) => (
                          <li key={ii} style={{ fontSize: '8.6pt' }}>
                            <RichText text={it} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* Decision Tree */}
                <div className="sub-heading">درەختی بڕیاردان (لە کاتی تاقیکردنەوەدا چی هەڵبژێریت؟)</div>
                {infographic.decisionTree.map((dt, dti) => (
                  <div key={dti} className="decision-row">
                    <div style={{ fontWeight: 800, fontSize: '9.1pt', marginBottom: 3 }}>
                      پرسیار: <RichText text={dt.question} />
                    </div>
                    <div className="book-grid-2" style={{ marginBottom: 0 }}>
                      <div style={{ fontSize: '8.6pt', color: '#065f46', background: '#ecfdf5', padding: '4px 7px', borderRadius: 5 }}>
                        <strong>بەڵێ ← </strong>
                        <RichText text={dt.yesPath} />
                      </div>
                      <div style={{ fontSize: '8.6pt', color: '#9f1239', background: '#fff1f2', padding: '4px 7px', borderRadius: 5 }}>
                        <strong>نەخێر ← </strong>
                        <RichText text={dt.noPath} />
                      </div>
                    </div>
                  </div>
                ))}

                {/* Comparison Table */}
                <div className="sub-heading"><RichText text={infographic.comparisonTable.title} /></div>
                <table className="book-table">
                  <thead>
                    <tr>
                      {infographic.comparisonTable.headers.map((h, hi) => (
                        <th key={hi}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {infographic.comparisonTable.rows.map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td key={ci}>
                            <RichText text={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Proportions Table */}
                <div className="sub-heading">خشتەی پەیوەندییە ڕاستەوانە و پێچەوانەکان</div>
                <table className="book-table">
                  <thead>
                    <tr>
                      <th>یاسا</th>
                      <th>پەیوەندی</th>
                      <th>کاریگەری لە پرسیاری وزاری</th>
                    </tr>
                  </thead>
                  <tbody>
                    {infographic.proportions.map((pr, pri) => (
                      <tr key={pri}>
                        <td><RichText text={pr.law} /></td>
                        <td style={{ fontWeight: 700, color: '#0369a1' }}><RichText text={pr.relation} /></td>
                        <td><RichText text={pr.effect} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Chapter Golden Summary */}
                <div className="callout-box callout-gold" style={{ marginTop: 8 }}>
                  <div className="callout-title">پۆختەی زێڕینی {chapter.numberLabel}:</div>
                  <ul className="book-list">
                    {chapter.summaryPoints.map((sp, spi) => (
                      <li key={spi}>
                        <RichText text={sp} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>
        );
      })}

      {/* =======================================================
          PART 8 — COMPLETE SI EQUIVALENT UNITS & OFFICIAL CONSTANTS
          ======================================================= */}
      <section className="page-break-before">
        <div
          className="part-banner"
          style={{ background: 'linear-gradient(135deg, #0f766e, #0284c7)' }}
        >
          <div className="part-banner-kicker">بەشی هەشتەم (Part 8) — چەکی مسۆگەری ٦ تا ٨ نمرەی وزاری</div>
          <h1>پۆختەی گشتی هەموو یەکە هاوتاکانی SI و نەگۆڕە فیزیاییەکان</h1>
          <p>
            هەموو یەکە هاوتاکانی بەشەکانی ١ تا ٧ (تێسلا، وێبەر، هێنری، ئۆم، G، μ₀، زەبر، گۆشەتەوژم و هتد) لە یەک خشتەی ڕەنگاوڕەنگدا.
          </p>
        </div>

        <div className="sub-heading" style={{ marginTop: 0 }}>
          ١. خشتەی تەواوی یەکە هاوتاکان (بەشی ١ تا ٧)
        </div>
        <table className="book-table">
          <thead>
            <tr>
              <th style={{ width: '8%' }}>بەش</th>
              <th style={{ width: '21%' }}>بڕی فیزیایی و هێما</th>
              <th style={{ width: '20%' }}>یاسای بنەڕەتی</th>
              <th style={{ width: '31%' }}>یەکە هاوتاکان (SI)</th>
              <th style={{ width: '20%' }}>تێبینی وزاری</th>
            </tr>
          </thead>
          <tbody>
            {EQUIVALENT_UNITS.map((u) => (
              <tr key={u.id}>
                <td style={{ textAlign: 'center', fontWeight: 700 }}>بەشی {u.chapterId}</td>
                <td>
                  <div style={{ fontWeight: 800 }}>{u.quantity}</div>
                  <div>
                    <MathBlock latex={u.symbol} /> (<span className="ltr-inline">{u.siUnit}</span>)
                  </div>
                </td>
                <td style={{ textAlign: 'center' }}>
                  <MathBlock latex={u.formulaLatex} />
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {u.equivalentsLatex.map((eq, i) => (
                      <span key={i} className="pill-sm pill-sky">
                        <MathBlock latex={eq} />
                      </span>
                    ))}
                  </div>
                </td>
                <td style={{ fontSize: '8.3pt', color: '#475569' }}>
                  {u.wizariNote ? <RichText text={u.wizariNote} /> : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="sub-heading">٢. نەگۆڕە فیزیاییە فەرمییەکانی تاقیکردنەوەی وزاری</div>
        <div className="book-grid-2">
          <table className="book-table">
            <thead>
              <tr>
                <th>بڕی نەگۆڕ</th>
                <th>هێما</th>
                <th>بەهای فەرمی SI</th>
              </tr>
            </thead>
            <tbody>
              {OFFICIAL_CONSTANTS.slice(0, 5).map((c, i) => (
                <tr key={i}>
                  <td>{c.name} (ب{c.ch})</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}><MathBlock latex={c.symbol} /></td>
                  <td><MathBlock latex={c.value} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="book-table">
            <thead>
              <tr>
                <th>بڕی نەگۆڕ</th>
                <th>هێما</th>
                <th>بەهای فەرمی SI</th>
              </tr>
            </thead>
            <tbody>
              {OFFICIAL_CONSTANTS.slice(5).map((c, i) => (
                <tr key={i}>
                  <td>{c.name} (ب{c.ch})</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}><MathBlock latex={c.symbol} /></td>
                  <td><MathBlock latex={c.value} /></td>
                </tr>
              ))}
              <tr>
                <td>نەگۆڕی بازنەیی و کارەبایی</td>
                <td style={{ textAlign: 'center', fontWeight: 700 }}><MathBlock latex={'\\pi,\\; \\varepsilon_0'} /></td>
                <td><MathBlock latex={'\\pi \\approx 3.1416,\\; \\varepsilon_0 = 8.85\\times 10^{-12}\\;\\text{F/m}'} /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* =======================================================
          PART 9 — FULL 150 WIZARI QUESTIONS BANK (2012–2026)
          ======================================================= */}
      <section className="page-break-before">
        <div
          className="part-banner"
          style={{ background: 'linear-gradient(135deg, #1e3a8a, #4338ca)' }}
        >
          <div className="part-banner-kicker">بەشی نۆیەم (Part 9) — گەورەترین بانکی شیکارکراوی وزاری</div>
          <h1>بانکی تەواوی {WIZARI_QUESTIONS.length} پرسیاری وزاری (٢٠١٢–٢٠٢٦) بە شیکاری ورد</h1>
          <p>
            پۆلێنکراو بەپێی بەشەکانی ١ تا ٧، لەگەڵ وێنە سەرلەنوێ کێشراوەکان، هەنگاوی شیکاری تەواو و ئاگاداری تەڵە وزارییەکان.
          </p>
        </div>

        {CHAPTERS.map((ch) => {
          const chQs = WIZARI_QUESTIONS.filter((q) => q.chapterId === ch.id);
          return (
            <div key={ch.id}>
              <div
                className="chapter-group-bar"
                style={{ background: CHAPTER_DARK_HEADER[ch.id] }}
              >
                <span>
                  پرسیارە وزارییەکانی {ch.numberLabel}: {ch.title}
                </span>
                <span>{chQs.length} پرسیاری شیکارکراو</span>
              </div>
              {chQs.map((q) => {
                wizariCounter += 1;
                return (
                  <QuestionPrintCard
                    key={q.id}
                    q={q}
                    indexNumber={wizariCounter}
                    showPredictionMeta={false}
                  />
                );
              })}
            </div>
          );
        })}
      </section>

      {/* =======================================================
          PART 10 — 2026–2027 PREDICTED FULL EXAM PAPER (50 Qs / 100 MARKS)
          ======================================================= */}
      <section className="page-break-before">
        <div
          className="part-banner"
          style={{ background: 'linear-gradient(135deg, #b45309, #be123c)' }}
        >
          <div className="part-banner-kicker">بەشی دەیەم (Part 10) — نموونەی تەواوی تاقیکردنەوەی گشتی</div>
          <h1>
            تاقیکردنەوەی پێشبینیکراوی ٢٠٢٦–٢٠٢٧ ({PREDICTED_2026_2027.length} پرسیار – ١٠٠ نمرە) بە شیکاری تەواو
          </h1>
          <p>
            کاتی فەرمی: ٣:٣٠ کاتژمێر • دابەشبوونی ڕێک وەک بلۆپرینتی وزاری (بەشی ١ تا ٥: ٧ پرسیار هەریەکە • بەشی ٦: ١١ پرسیار • بەشی ٧: ٤ پرسیار)
          </p>
        </div>

        {PREDICTED_2026_2027.map((q, idx) => (
          <QuestionPrintCard
            key={q.id}
            q={q}
            indexNumber={idx + 1}
            showPredictionMeta={true}
          />
        ))}
      </section>

      {/* =======================================================
          PART 11 — 160 SMART FLASHCARDS QUICK REVIEW
          ======================================================= */}
      <section className="page-break-before">
        <div
          className="part-banner"
          style={{ background: 'linear-gradient(135deg, #065f46, #0d9488)' }}
        >
          <div className="part-banner-kicker">بەشی یازدەیەم (Part 11) — پێداچوونەوەی خێرای شەوی پێش تاقیکردنەوە</div>
          <h1>پێداچوونەوەی خێرای {FLASHCARDS.length} فلاش کارتە زیرەکەکە (بەشی ١ تا ٧)</h1>
          <p>
            پێناسە وزارییەکان، کارتی وێنەییەکان، یاسا و ڕێژەکان، یەکە هاوتاکان و تەڵە زێڕینەکان بۆ خوێندنەوەی خێرا و بیرخستنەوە.
          </p>
        </div>

        {CHAPTERS.map((ch) => {
          const chCards = FLASHCARDS.filter((fc) => fc.chapterId === ch.id);
          return (
            <div key={ch.id}>
              <div
                className="chapter-group-bar"
                style={{ background: CHAPTER_DARK_HEADER[ch.id] }}
              >
                <span>
                  فلاش کارتەکانی {ch.numberLabel}: {ch.title}
                </span>
                <span>{chCards.length} کارت</span>
              </div>

              <div className="book-grid-2">
                {chCards.map((fc, idx) => (
                  <div
                    key={fc.id}
                    className="flashcard-print"
                    data-book-flashcard={fc.id}
                    style={{ borderTopColor: FC_CAT_COLORS[fc.category] }}
                  >
                    <div className="q-header" style={{ marginBottom: 0 }}>
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        <span
                          className="pill-sm"
                          style={{
                            background: `${FC_CAT_COLORS[fc.category]}1a`,
                            color: FC_CAT_COLORS[fc.category],
                          }}
                        >
                          {FC_CAT_LABELS[fc.category]} #{idx + 1}
                        </span>
                        <span className="pill-sm">کەرتی {fc.sectionId}</span>
                      </div>
                      {fc.frequencyTag && (
                        <span className="pill-sm pill-gold">{fc.frequencyTag}</span>
                      )}
                    </div>

                    <div className="fc-front">
                      <RichText text={fc.front} />
                      {fc.frontLatex && <MathBlock latex={fc.frontLatex} display />}
                    </div>

                    <div className="fc-back">
                      <strong>وەڵام: </strong>
                      <RichText text={fc.back} />
                      {fc.backLatex && <MathBlock latex={fc.backLatex} display />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* =======================================================
          FULL-BLEED COLORFUL BACK COVER
          ======================================================= */}
      <section className="book-back-cover">
        <div className="cover-grid-bg" />
        <div className="cover-glow-top" />
        <div className="cover-glow-bottom" />

        <div className="cover-inner" style={{ justifyContent: 'space-between' }}>
          <div className="cover-top-bar">
            <span className="cover-edition-pill">کتێبی گشتگیری فیزیای پۆلی ١٢ی زانستی</span>
            <span className="cover-badge-offline">بەشەکانی ١ تا ٧ تەواو</span>
          </div>

          <div style={{ textAlign: 'center', maxWidth: '155mm', margin: '0 auto' }}>
            <div style={{ fontSize: '11pt', color: '#7dd3fc', fontWeight: 700, marginBottom: '4mm' }}>
              پەیامی کۆتایی بۆ قوتابییە ماندوونەناسەکانی پۆلی ١٢
            </div>
            <h1 style={{ color: '#ffffff', fontSize: '21pt', marginBottom: '5mm' }}>
              سەرکەوتن لە فیزیادا تێگەیشتنە، نەک لەبەرکردنی کوێرانە!
            </h1>
            <div className="cover-gold-rule" />
            <p style={{ color: '#e2e8f0', fontSize: '11pt', lineHeight: 1.85, marginBottom: '8mm' }}>
              تۆ ئێستا تەواوی زانیاری، شەرحی لە سفرەوە، یاسا، وێنە HD، ئینفۆگرافیک،
              فلاش کارت، ١٥٠ پرسیاری وزاری و ٥٠ پرسیاری پێشبینیکراوی ٢٠٢٦–٢٠٢٧ت لەبەردەستدایە.
              بە پلانێکی ڕۆژانەی ڕێک و متمانە بەخۆبوون، نمرەی ١٠٠ لە فیزیا مسۆگەرە!
            </p>

            <div
              style={{
                background: 'rgba(15, 23, 42, 0.72)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                borderRadius: 14,
                padding: '12px 16px',
                textAlign: 'right',
              }}
            >
              <div style={{ color: '#fbbf24', fontWeight: 800, fontSize: '10.5pt', marginBottom: 6 }}>
                لیستی دڵنیابوونەوە پێش ڕۆژی تاقیکردنەوەی وزاری:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: '9.4pt', color: '#e2e8f0' }}>
                <div>✓ هەموو ٢٢ کەرتی بەشەکانی ١ تا ٧ خوێندراون</div>
                <div>✓ وێنە HDکان و یاساکانی دەستی ڕاست چەسپاون</div>
                <div>✓ یەکە هاوتاکانی تێسلا، وێبەر، هێنری و ئۆم جێگیرن</div>
                <div>✓ بەشی ٦ (٢٣٪ی وزاری — RLC و لێنز) تەواوە</div>
                <div>✓ ١٥٠ پرسیاری وزاری و ٦٦ پشکنین شیکارکراون</div>
                <div>✓ تاقیکردنەوەی ٥٠ پرسیاری ٢٠٢٦–٢٠٢٧ ئەنجامدراوە</div>
              </div>
            </div>
          </div>

          <div className="cover-footer">
            <span>{OMITTED_CHAPTERS_NOTE}</span>
          </div>
        </div>
      </section>
    </div>
  );
};
