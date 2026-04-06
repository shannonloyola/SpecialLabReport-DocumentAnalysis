import {
  AnalysisResult,
  AnalysisSettings,
  CognitiveLevel,
  CoverageStatus,
  MatchEvidence,
  ParsedChunk,
  ParsedQuestion,
  Recommendation,
} from "../types/analysis";
import {
  buildTfIdfModel,
  buildTfIdfVector,
  cosineSimilarity,
  extractKeyTerms,
  tokenize,
} from "./tfidfService";
import { buildConceptCoverage, buildSuggestedQuestions } from "./conceptExtractionService";

const COGNITIVE_ORDER: Record<CognitiveLevel, number> = {
  Remember: 1,
  Understand: 2,
  Apply: 3,
  Analyze: 4,
};

export const defaultAnalysisSettings: AnalysisSettings = {
  fullCoverageThreshold: 0.55,
  partialCoverageThreshold: 0.3,
  maxTopMatches: 3,
  enableCognitiveCheck: true,
};

function detectCognitiveLevel(text: string): CognitiveLevel {
  const lower = text.toLowerCase();
  if (/implement|calculate|solve|build|write|construct/.test(lower)) return "Apply";
  if (/compare|contrast|analyze|evaluate|critique|differentiate/.test(lower)) return "Analyze";
  if (/explain|describe|summarize|interpret|discuss/.test(lower)) return "Understand";
  if (/define|list|name|identify|recall/.test(lower)) return "Remember";
  return "Understand";
}

function detectChunkDepth(text: string): CognitiveLevel {
  const lower = text.toLowerCase();
  if (/exercise|practice|worked example|example|project|implementation/.test(lower)) return "Apply";
  if (/compare|contrast|analyze|evaluate|advantages|limitations/.test(lower)) return "Analyze";
  if (/explain|describe|overview|summary|purpose/.test(lower)) return "Understand";
  return "Remember";
}

function classifyCoverage(score: number, settings: AnalysisSettings): CoverageStatus {
  if (score >= settings.fullCoverageThreshold) return "Fully Covered";
  if (score >= settings.partialCoverageThreshold) return "Partially Covered";
  return "Low Coverage";
}

function classifyConfidence(topScore: number, secondScore: number, matchedTerms: string[]): "High" | "Medium" | "Low" {
  const gap = topScore - secondScore;
  if ((topScore >= 0.50 && gap >= 0.10 && matchedTerms.length >= 2) || matchedTerms.length >= 3) return "High";
  if (topScore >= 0.3 && matchedTerms.length >= 2) return "Medium";
  return "Low";
}

function uniqueTerms(values: string[]) {
  return Array.from(new Set(values)).filter(Boolean);
}

function buildCoverageReason(
  status: CoverageStatus,
  evidence: MatchEvidence,
  questionLevel: CognitiveLevel,
  chunkLevel: CognitiveLevel,
  cognitiveCheckEnabled: boolean
) {
  const base =
    status === "Fully Covered"
      ? `${evidence.chunkLabel} strongly matches the question content.`
      : status === "Partially Covered"
      ? `${evidence.chunkLabel} covers some of the key ideas, but the support is incomplete.`
      : `${evidence.chunkLabel} has weak overlap with the question, so the reviewer support is limited.`;

  if (!cognitiveCheckEnabled) {
    return `${base} Top match score: ${(evidence.score * 100).toFixed(0)}%.`;
  }

  if (COGNITIVE_ORDER[questionLevel] > COGNITIVE_ORDER[chunkLevel]) {
    return `${base} The question asks for ${questionLevel.toLowerCase()}-level thinking, while the reviewer content looks closer to ${chunkLevel.toLowerCase()}-level support.`;
  }

  return `${base} The reviewer depth is broadly aligned with the question's expected thinking level.`;
}

function buildRecommendation(
  status: CoverageStatus,
  matchedTerms: string[],
  missingTerms: string[],
  bestMatchLabel: string
) {
  if (status === "Fully Covered") {
    return `Review ${bestMatchLabel} first. It already covers the main terms: ${matchedTerms.slice(0, 4).join(", ")}.`;
  }

  if (status === "Partially Covered") {
    const missing = missingTerms.slice(0, 4).join(", ");
    return missing
      ? `Strengthen the reviewer around ${missing} and add a clearer example near ${bestMatchLabel}.`
      : `Add a clearer explanation or worked example near ${bestMatchLabel} to close the gap.`;
  }

  const missing = missingTerms.slice(0, 4).join(", ");
  return missing
    ? `Add new reviewer content for ${missing} or revise the quiz scope if those ideas were not taught.`
    : `This question likely needs new reviewer coverage or a quiz revision to match what was taught.`;
}

export function analyzeQuizAgainstSlides(
  questions: ParsedQuestion[],
  chunks: ParsedChunk[],
  settings: AnalysisSettings = defaultAnalysisSettings
): AnalysisResult {
  if (!questions.length || !chunks.length) {
    return {
      questions: [],
      summary: {
        totalQuestions: questions.length,
        fullyCovered: 0,
        partiallyCovered: 0,
        lowCoverage: questions.length,
        overallCoverageScore: 0,
        cognitiveMismatchCount: 0,
      },
      recommendations: [],
      suggestedQuestions: [],
      conceptCoverage: [],
      parseWarnings: [],
    };
  }

  const model = buildTfIdfModel([
    ...questions.map((question) => ({ id: `question-${question.id}`, text: question.normalizedText })),
    ...chunks.map((chunk) => ({ id: chunk.id, text: chunk.rawText })),
  ]);

  const chunkVectors = chunks.reduce<Record<string, Record<string, number>>>((acc, chunk) => {
    acc[chunk.id] = buildTfIdfVector(chunk.rawText, model);
    return acc;
  }, {});

  const analyzedQuestions = questions.map((question) => {
    const questionVector = buildTfIdfVector(question.normalizedText, model);
    const questionTerms = uniqueTerms([...question.detectedConcepts, ...tokenize(question.normalizedText)]);

    const rankedMatches = chunks
      .map((chunk) => {
        const baseScore = cosineSimilarity(questionVector, chunkVectors[chunk.id]);
        const matchedTerms = questionTerms.filter((term) => chunk.tokens.includes(term));
        const missingTerms = questionTerms.filter((term) => !chunk.tokens.includes(term));
        
        let matchedMagnitude = 0;
        let questionMagnitude = 0;
        Object.keys(questionVector).forEach((key) => {
          questionMagnitude += questionVector[key];
          if (chunkVectors[chunk.id][key]) {
            matchedMagnitude += questionVector[key];
          }
        });
        const inclusionRatio = questionMagnitude > 0 ? matchedMagnitude / questionMagnitude : 0;
        
        let boostedScore = Math.max(baseScore, inclusionRatio * 0.85);
        if (matchedTerms.length >= 4) {
          boostedScore = Math.max(boostedScore, 1.0);
        } else if (matchedTerms.length === 3) {
          boostedScore = Math.max(boostedScore, 0.85);
        } else if (matchedTerms.length === 2 && inclusionRatio > 0.3) {
          boostedScore = Math.max(boostedScore, 0.55);
        }
        
        const finalScore = Math.min(1.0, boostedScore);

        const evidence: MatchEvidence = {
          chunkId: chunk.id,
          chunkLabel: chunk.label,
          score: finalScore,
          matchedTerms,
          missingTerms,
          preview: chunk.rawText.slice(0, 180).trim(),
          pageOrSlideNumber: chunk.pageOrSlideNumber,
        };

        return {
          chunk,
          evidence,
        };
      })
      .sort((a, b) => b.evidence.score - a.evidence.score);

    const topMatches = rankedMatches.slice(0, settings.maxTopMatches).map((entry) => entry.evidence);
    const bestEntry = rankedMatches[0];
    const secondScore = rankedMatches[1]?.evidence.score ?? 0;
    const bestMatch = bestEntry.evidence;
    const supportingLevel = detectChunkDepth(bestEntry.chunk.rawText);
    const coverageStatus = classifyCoverage(bestMatch.score, settings);
    const confidenceLevel = classifyConfidence(bestMatch.score, secondScore, bestMatch.matchedTerms);
    const coverageReason = buildCoverageReason(
      coverageStatus,
      bestMatch,
      question.cognitiveLevel,
      supportingLevel,
      settings.enableCognitiveCheck
    );
    const recommendation = buildRecommendation(
      coverageStatus,
      bestMatch.matchedTerms,
      bestMatch.missingTerms,
      bestMatch.chunkLabel
    );

    return {
      questionId: question.id,
      questionText: question.rawText,
      detectedConcepts: question.detectedConcepts,
      bestMatchScore: bestMatch.score,
      coverageStatus,
      confidenceLevel,
      cognitiveLevel: question.cognitiveLevel,
      supportingCognitiveLevel: supportingLevel,
      bestMatchLabel: bestMatch.chunkLabel,
      topMatches,
      matchedTerms: bestMatch.matchedTerms,
      missingTerms: bestMatch.missingTerms,
      coverageReason,
      recommendation,
    };
  });

  const fullyCovered = analyzedQuestions.filter((question) => question.coverageStatus === "Fully Covered").length;
  const partiallyCovered = analyzedQuestions.filter((question) => question.coverageStatus === "Partially Covered").length;
  const lowCoverage = analyzedQuestions.filter((question) => question.coverageStatus === "Low Coverage").length;
  const cognitiveMismatchCount = analyzedQuestions.filter(
    (question) => COGNITIVE_ORDER[question.cognitiveLevel] > COGNITIVE_ORDER[question.supportingCognitiveLevel]
  ).length;

  const summary = {
    totalQuestions: analyzedQuestions.length,
    fullyCovered,
    partiallyCovered,
    lowCoverage,
    overallCoverageScore:
      analyzedQuestions.length === 0
        ? 0
        : Math.round(
            (analyzedQuestions.reduce((sum, question) => sum + question.bestMatchScore, 0) / analyzedQuestions.length) * 100
          ),
    cognitiveMismatchCount,
  };

  const conceptCoverage = buildConceptCoverage(questions, chunks);

  const recommendations: Recommendation[] = [];

  analyzedQuestions.forEach((question) => {
    if (question.coverageStatus === "Low Coverage") {
      recommendations.push({
        id: `rec-low-${question.questionId}`,
        type: "Add Reviewer Content",
        severity: "high",
        title: `Low support for Question ${question.questionId}`,
        description: question.recommendation,
        affectedQuestionIds: [question.questionId],
      });
    } else if (question.coverageStatus === "Partially Covered") {
      recommendations.push({
        id: `rec-partial-${question.questionId}`,
        type: "Add Example",
        severity: "medium",
        title: `Partial support for Question ${question.questionId}`,
        description: question.recommendation,
        affectedQuestionIds: [question.questionId],
      });
    }

    if (settings.enableCognitiveCheck && COGNITIVE_ORDER[question.cognitiveLevel] > COGNITIVE_ORDER[question.supportingCognitiveLevel]) {
      recommendations.push({
        id: `rec-cognitive-${question.questionId}`,
        type: "Revise Quiz",
        severity: "medium",
        title: `Thinking-level mismatch in Question ${question.questionId}`,
        description: `The question expects ${question.cognitiveLevel.toLowerCase()}-level thinking, but the supporting reviewer section looks closer to ${question.supportingCognitiveLevel.toLowerCase()}-level coverage.`,
        affectedQuestionIds: [question.questionId],
      });
    }
  });

  const suggestedQuestions = buildSuggestedQuestions(conceptCoverage, chunks);

  return {
    questions: analyzedQuestions,
    summary,
    recommendations,
    suggestedQuestions,
    conceptCoverage,
    parseWarnings: [],
  };
}

export function extractQuestionParts(rawText: string): { stem: string; choices: string[] } {
  // Regex to reliably find markers like " A.", " B)", "a.", "\nA ", or " A " (capital A followed by capital word)
  const optionRegex = /(?:\s+|^)([A-Ea-e][.)]\s+|[A-E]\s+(?=[A-Z][a-z]))/g;
  
  let match;
  let firstIndex = -1;
  const matches = [];
  
  while ((match = optionRegex.exec(rawText)) !== null) {
     if (firstIndex === -1) {
         firstIndex = match.index;
     }
     matches.push({ index: match.index, text: match[0] });
  }

  // Only slice the prompt if we found at least 2 distinct option markers (like A and B).
  // This prevents accidentally slicing sentences like "What is Vitamin A. It is good."
  if (firstIndex !== -1 && matches.length > 1) {
     const stem = rawText.substring(0, firstIndex).trim();
     const choices = [];
     for (let i = 0; i < matches.length; i++) {
        const start = matches[i].index;
        const end = i + 1 < matches.length ? matches[i+1].index : rawText.length;
        choices.push(rawText.substring(start, end).trim());
     }
     return { stem, choices };
  }
  
  return { stem: rawText.trim(), choices: [] };
}

export function buildParsedQuestion(rawText: string, id: number): ParsedQuestion {
  const parts = extractQuestionParts(rawText);
  return {
    id,
    rawText: rawText.trim(),
    normalizedText: tokenize(parts.stem).join(" "),
    detectedConcepts: extractKeyTerms(parts.stem, 4),
    cognitiveLevel: detectCognitiveLevel(parts.stem),
  };
}

export function buildParsedChunk(
  rawText: string,
  chunkIndex: number,
  label: string,
  sourceType: ParsedChunk["sourceType"],
  pageOrSlideNumber?: number
): ParsedChunk {
  const keyTerms = extractKeyTerms(rawText, 6);
  return {
    id: `${sourceType}-${chunkIndex}`,
    sourceType,
    chunkIndex,
    label,
    title: label,
    rawText: rawText.trim(),
    normalizedText: tokenize(rawText).join(" "),
    tokens: tokenize(rawText),
    keyTerms,
    pageOrSlideNumber,
  };
}
