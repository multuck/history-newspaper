export type DifficultyLevel = "elem_mid" | "elem_high" | "middle" | "high";

export const LEVEL_LABELS: Record<DifficultyLevel, string> = {
  elem_mid: "초4~5",
  elem_high: "초6",
  middle: "중1~3",
  high: "고1~3"
};

export interface PhotoAsset {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  license: string;
}

export interface KeyNumber {
  value: string;
  label: string;
}

export interface FactVsInference {
  title: string;
  leftTitle: string;
  leftItems: string[];
  rightTitle: string;
  rightItems: string[];
  footnote?: string;
}

export interface FeatureItem {
  icon: string;
  title: string;
  body: string;
}

export interface PersonProfile {
  name: string;
  summary: string;
}

export interface MilestoneItem {
  year: string;
  event: string;
}

export interface TimelineNode {
  period: string;
  title: string;
  detail: string;
}

export interface ProcessStep {
  step: number;
  title: string;
  desc: string;
}

export interface QuizQuestion {
  id: string;
  type: "mcq" | "ox" | "short" | "essay";
  prompt: string;
  choices?: string[];
  answer?: number | boolean | string;
  acceptableAnswers?: string[];
  sampleAnswer?: string;
  explanation: string;
}

export interface DeepReadingSection {
  subheading: string;
  paragraphs: string[];
}

export interface VocabItem {
  word: string;
  hanja?: string;
  meaning: string;
}

export interface NewspaperIssue {
  meta: {
    issueNumber: number;
    stageNumber: number;
    stageTitle: string;
    topic: string;
    level: DifficultyLevel;
    curriculumRef: string;
    readingMinutes?: number;
  };
  page1: {
    headline: string;
    lead: string;
    leftColumnParagraphs: string[];
    rightColumnParagraphs: string[];
    photos: PhotoAsset[];
    keyNumbersTitle?: string;
    keyNumbers: KeyNumber[];
    factVsInference: FactVsInference;
  };
  page1_cont: {
    kicker: string;
    title: string;
    sections: DeepReadingSection[];
    vocabulary: VocabItem[];
  };
  page2: {
    section04: {
      title: string;
      tag: string;
      intro: string;
      illustration: {
        src: string;
        alt: string;
        caption: string;
        credit: string;
      };
      features: FeatureItem[];
      quote: {
        text: string;
        label: string;
      };
    };
    section05: {
      title: string;
      tag: string;
      intro: string;
      people: PersonProfile[];
      milestonesTitle: string;
      milestones: MilestoneItem[];
    };
    section06: {
      title: string;
      tag: string;
      timeline: TimelineNode[];
      comparison: {
        leftTitle: string;
        leftItems: string[];
        rightTitle: string;
        rightItems: string[];
      };
      processTitle: string;
      processSteps: ProcessStep[];
    };
  };
  page3_quiz: {
    title: string;
    subtitle: string;
    questions: QuizQuestion[];
  };
}

export interface CurriculumItem {
  issueNumber: number;
  stageNumber: number;
  stageTitle: string;
  topic: string;
}

export interface IssueIndex {
  generatedAt: string;
  issues: Record<
    string,
    {
      issueNumber: number;
      stageNumber: number;
      stageTitle: string;
      topic: string;
      levels: DifficultyLevel[];
    }
  >;
}

export interface RenderContext {
  childName: string;
  dateLabel: string;
}
