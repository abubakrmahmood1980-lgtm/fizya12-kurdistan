import { WIZARI_QUESTIONS } from './wizariQuestions';
import { PREDICTED_2026_2027 } from './predicted2026_2027';
import { QuizQuestion } from '../types';

export const ALL_QUESTIONS: QuizQuestion[] = [...WIZARI_QUESTIONS, ...PREDICTED_2026_2027];

export const WIZARI_ANALYTICS_2015_2026 = {
  totalQuestionsExam: 50,
  marksPerQuestion: 2,
  examDurationMinutes: 210, // 3:30 hours
  chapterWeights: [
    { ch: 1, name: 'بەشی ١: جووڵەی بەخول و کێشکردن', marks: '١٢ - ١٦', avgQ: 7, pct: 14, color: '#38bdf8' },
    { ch: 2, name: 'بەشی ٢: هاوسەنگی و داینەمیک', marks: '١٢ - ١٦', avgQ: 7, pct: 14, color: '#a78bfa' },
    { ch: 3, name: 'بەشی ٣: لەرزین و شەپۆلەکان', marks: '١٢ - ١٤', avgQ: 7, pct: 14, color: '#34d399' },
    { ch: 4, name: 'بەشی ٤: دەنگ', marks: '١٢ - ١٤', avgQ: 7, pct: 14, color: '#fb923c' },
    { ch: 5, name: 'بەشی ٥: موگناتیسی', marks: '١٤ - ١٦', avgQ: 7, pct: 15, color: '#f472b6' },
    { ch: 6, name: 'بەشی ٦: کارۆموگنەکاری و AC', marks: '٢٠ - ٢٤', avgQ: 11, pct: 23, color: '#fbbf24' },
    { ch: 7, name: 'بەشی ٧: بەیەکداچوون، لادان و لەیزەر', marks: '٨ - ١٢', avgQ: 4, pct: 10, color: '#2dd4bf' },
  ],
  questionTypeSplit: [
    { label: 'بیرکاری و یاسا (حیسابات)', pct: 48, color: '#38bdf8' },
    { label: 'تێگەیشتن و پێناسە و تەڵە', pct: 28, color: '#34d399' },
    { label: 'پرسیاری وێنەیی و هێڵکاری', pct: 16, color: '#fbbf24' },
    { label: 'یەکە هاوتاکان (SI)', pct: 8, color: '#f472b6' },
  ],
  topTrends2026_2027: [
    'بەشی ٦ (کارۆموگنەکاری و سوڕەکانی AC) هێشتا گەورەترین بەشە بە ٢٠ تا ٢٤ نمرە — بایەخێکی زۆر بە سوڕی RLC (دواییەک و هاوڕێک)، ئاڕاستەدارە ڕەوگەییەکان، و دوو ترانسفۆرمەری دواییەک بدە.',
    'لە هەموو تاقیکردنەوەیەکدا ٧ تا ٩ پرسیاری ڕاستەوخۆ وێنە و هێڵکاری کتێبن (یاسای دەستی ڕاست، لێنز، ڕەوگەی AC، دۆپلەر، هارمۆنی بۆڕییەکان، زەبر لەسەر لەوحە).',
    '٣ تا ٤ پرسیاری مسۆگەر لەسەر یەکە هاوتاکانە (تێسلا، وێبەر، هێنری، ئۆم، نەگۆڕی $G$ و $\\mu_0$).',
    'بەشی ٧ تەنها ٢٦ لاپەڕەیە بەڵام ٨ تا ١٢ نمرەی مسۆگەری لەسەرە (بەتایبەت برژۆڵەی تاریکی پلە $k$، درزەکی لادان، و لەیزەر)!',
    'ئاگاداربە: هیچ پرسیارێک لە بەشەکانی ٨ و ٩ و ١٠ نایەتەوە چونکە تەرک کراون!',
  ],
};
