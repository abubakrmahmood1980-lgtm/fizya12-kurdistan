import { SELF_STUDY_GUIDES_1_3 } from './selfStudyGuides1_3';
import { SELF_STUDY_GUIDES_4_7 } from './selfStudyGuides4_7';
import { CheckpointQuestion, SectionSelfStudyGuide } from './selfStudyTypes';

export type {
  KeywordRule,
  ConceptualQA,
  CheckpointQuestion,
  SectionSelfStudyGuide,
} from './selfStudyTypes';

export const SELF_STUDY_GUIDES: Record<string, SectionSelfStudyGuide> = {
  ...SELF_STUDY_GUIDES_1_3,
  ...SELF_STUDY_GUIDES_4_7,
};

export const ALL_CHECKPOINT_QUESTIONS: CheckpointQuestion[] = Object.values(
  SELF_STUDY_GUIDES
).flatMap((g) => g.checkpoints);
