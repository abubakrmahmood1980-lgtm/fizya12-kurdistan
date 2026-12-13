export interface KeywordRule {
  phrase: string;       // وشەی کلیل لە پرسیاردا (e.g. "لە وەستانەوە دەستپێدەکات")
  meaning: string;      // واتا و هاوکێشە بە KaTeX (e.g. "$\\omega_i = 0$")
  tip: string;          // ڕوونکردنەوەی خێرا بۆ قوتابی
}

export interface ConceptualQA {
  question: string;     // پرسیاری تێگەیشتن/هۆکار/بەراوردی کتێب و مەلزەمە
  answer: string;       // وەڵامی تەواو، سادە و زانستی بە کوردی
}

export interface CheckpointQuestion {
  id: string;           // e.g. "cp-1-1-1"
  sectionId: string;    // e.g. "1-1"
  difficulty: 'ئاسان' | 'مامناوەند' | 'تەڵەی وزاری';
  question: string;
  hint: string;         // ئاماژەی مامۆستا پێش بینینی وەڵام
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;  // شیکاری هەنگاو بە هەنگاو
}

export interface SectionSelfStudyGuide {
  sectionId: string;
  studyMinutes: number;          // e.g. 15..25
  fromZeroStory: string;         // شەرحی گەرم و سادەی مامۆستا لە سفرەوە (٢-٣ پەرەگرافی کورت و ڕوون بە نموونەی ژیانی ڕۆژانە)
  keywordDecoder: KeywordRule[]; // ٤ تا ٥ کلیلە وشەی پرسیار
  howToChooseFormula: string[];  // ٣ تا ٤ ڕێسای سادە: کەی کام یاسا هەڵبژێریت + گۆڕینی یەکەکان
  whyAndHowQA: ConceptualQA[];   // ٣ تا ٤ پرسیار و وەڵامی تەواوی "بۆچی؟ / چۆن؟ / جیاوازی چییە؟" (بەدیل بۆ مەلزەمە!)
  checkpoints: CheckpointQuestion[]; // ڕێک ٣ پرسیاری پشکنینی تێگەیشتن (١ ئاسان، ١ مامناوەند، ١ تەڵەی وزاری)
}
