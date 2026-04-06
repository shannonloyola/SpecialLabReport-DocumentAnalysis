import { CognitiveLevel, ConceptCoverage, ParsedChunk, ParsedQuestion, SuggestedQuestion } from "../types/analysis";

function uniqueValues(values: string[]) {
  return Array.from(new Set(values)).filter(Boolean);
}

function detectSuggestedLevel(chunks: ParsedChunk[]): CognitiveLevel {
  const combined = chunks.map((chunk) => chunk.rawText.toLowerCase()).join(" ");
  if (/exercise|practice|worked example|implementation|calculate/.test(combined)) return "Apply";
  if (/compare|contrast|advantages|limitations|analyze/.test(combined)) return "Analyze";
  if (/explain|purpose|overview|summary/.test(combined)) return "Understand";
  return "Remember";
}

function buildStem(concept: string, level: CognitiveLevel) {
  switch (level) {
    case "Analyze":
      return `Compare how ${concept} is used across the reviewer content.`;
    case "Apply":
      return `Apply ${concept} to a simple example based on the reviewer content.`;
    case "Remember":
      return `Define ${concept} based on the reviewer content.`;
    default:
      return `Explain the role of ${concept} in the reviewer content.`;
  }
}

export function buildConceptCoverage(questions: ParsedQuestion[], chunks: ParsedChunk[]): ConceptCoverage[] {
  const quizConceptCounts = questions.reduce<Record<string, number>>((acc, question) => {
    question.detectedConcepts.forEach((concept) => {
      acc[concept] = (acc[concept] || 0) + 1;
    });
    return acc;
  }, {});

  const reviewerConceptCounts = chunks.reduce<Record<string, number>>((acc, chunk) => {
    chunk.keyTerms.forEach((term, index) => {
      const weight = Math.max(1, 3 - index);
      acc[term] = (acc[term] || 0) + weight;
    });
    return acc;
  }, {});

  const allConcepts = uniqueValues([...Object.keys(quizConceptCounts), ...Object.keys(reviewerConceptCounts)]);

  return allConcepts
    .map((concept) => {
      const quizFrequency = quizConceptCounts[concept] || 0;
      const reviewerFrequency = reviewerConceptCounts[concept] || 0;
      const supportingChunkLabels = uniqueValues(
        chunks.filter((chunk) => chunk.keyTerms.includes(concept)).slice(0, 3).map((chunk) => chunk.label)
      );
      const coverageScore = reviewerFrequency === 0 ? 0 : Math.min(100, Math.round((quizFrequency / reviewerFrequency) * 100));

      return {
        concept,
        quizFrequency,
        reviewerFrequency,
        coverageScore,
        gap: reviewerFrequency - quizFrequency,
        supportingChunkLabels,
      };
    })
    .filter((concept) => concept.reviewerFrequency > 0)
    .sort((a, b) => b.gap - a.gap || a.coverageScore - b.coverageScore || a.concept.localeCompare(b.concept));
}

export function buildSuggestedQuestions(conceptCoverage: ConceptCoverage[], chunks: ParsedChunk[]): SuggestedQuestion[] {
  return conceptCoverage
    .filter((concept) => concept.gap >= 2 && concept.coverageScore < 60)
    .slice(0, 5)
    .map((concept, index) => {
      const supportingChunks = chunks.filter((chunk) => concept.supportingChunkLabels.includes(chunk.label)).slice(0, 2);
      const recommendedCognitiveLevel = detectSuggestedLevel(supportingChunks);

      return {
        id: `suggested-${index + 1}`,
        concept: concept.concept,
        rationale: `The reviewer emphasizes ${concept.concept}, but the quiz gives it limited attention.`,
        sourceChunkIds: supportingChunks.map((chunk) => chunk.id),
        supportingChunkLabels: supportingChunks.map((chunk) => chunk.label),
        suggestedStem: buildStem(concept.concept, recommendedCognitiveLevel),
        recommendedCognitiveLevel,
      };
    });
}
