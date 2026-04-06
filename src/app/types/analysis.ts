export type CoverageStatus = "Fully Covered" | "Partially Covered" | "Low Coverage";

export type CognitiveLevel = "Remember" | "Understand" | "Apply" | "Analyze";

export interface AnalysisSettings {
  fullCoverageThreshold: number;
  partialCoverageThreshold: number;
  maxTopMatches: number;
  enableCognitiveCheck: boolean;
}

export interface FileMeta {
  name: string;
  size: number;
  type?: string;
}

export interface ParsedQuestion {
  id: number;
  rawText: string;
  normalizedText: string;
  detectedConcepts: string[];
  cognitiveLevel: CognitiveLevel;
}

export interface ParsedChunk {
  id: string;
  sourceType: "pptx" | "pdf" | "txt" | "docx" | "unknown";
  chunkIndex: number;
  label: string;
  title?: string;
  rawText: string;
  normalizedText: string;
  tokens: string[];
  keyTerms: string[];
  pageOrSlideNumber?: number;
}

export interface MatchEvidence {
  chunkId: string;
  chunkLabel: string;
  score: number;
  matchedTerms: string[];
  missingTerms: string[];
  preview: string;
  pageOrSlideNumber?: number;
}

export interface QuestionAnalysis {
  questionId: number;
  questionText: string;
  detectedConcepts: string[];
  bestMatchScore: number;
  coverageStatus: CoverageStatus;
  confidenceLevel: "High" | "Medium" | "Low";
  cognitiveLevel: CognitiveLevel;
  supportingCognitiveLevel: CognitiveLevel;
  bestMatchLabel: string;
  topMatches: MatchEvidence[];
  matchedTerms: string[];
  missingTerms: string[];
  coverageReason: string;
  recommendation: string;
}

export interface Recommendation {
  id: string;
  type: "Add Reviewer Content" | "Revise Quiz" | "Add Example" | "Add Question";
  severity: "high" | "medium" | "low";
  title: string;
  description: string;
  affectedQuestionIds: number[];
}

export interface SuggestedQuestion {
  id: string;
  concept: string;
  rationale: string;
  sourceChunkIds: string[];
  supportingChunkLabels: string[];
  suggestedStem: string;
  recommendedCognitiveLevel: CognitiveLevel;
}

export interface ConceptCoverage {
  concept: string;
  quizFrequency: number;
  reviewerFrequency: number;
  coverageScore: number;
  gap: number;
  supportingChunkLabels: string[];
}

export interface AnalysisResult {
  questions: QuestionAnalysis[];
  summary: {
    totalQuestions: number;
    fullyCovered: number;
    partiallyCovered: number;
    lowCoverage: number;
    overallCoverageScore: number;
    cognitiveMismatchCount: number;
  };
  recommendations: Recommendation[];
  suggestedQuestions: SuggestedQuestion[];
  conceptCoverage: ConceptCoverage[];
  parseWarnings: string[];
}

export interface AnalysisSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: "idle" | "processing" | "completed" | "failed";
  quizFile: FileMeta | null;
  reviewerFile: FileMeta | null;
  quizText?: string;
  reviewerText?: string;
  parsedQuestions: ParsedQuestion[];
  parsedChunks: ParsedChunk[];
  result: AnalysisResult | null;
  settings: AnalysisSettings;
}
