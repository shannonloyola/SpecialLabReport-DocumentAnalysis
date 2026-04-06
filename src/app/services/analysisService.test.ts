import { analyzeQuizAgainstSlides } from './analysisService';
import { ParsedQuestion, ParsedChunk } from '../types/analysis';

describe('analysisService', () => {
  it('classifies fully covered question when reviewer text has strong overlap', () => {
    const questions: ParsedQuestion[] = [{
      id: 1,
      rawText: 'Explain TF-IDF formula and application.',
      normalizedText: 'explain tf idf formula application',
      detectedConcepts: ['tf', 'idf', 'formula'],
      cognitiveLevel: 'Understand',
    }];
    const slides: ParsedChunk[] = [{
      id: 'pptx-1',
      sourceType: 'pptx',
      chunkIndex: 1,
      label: 'Slide 1',
      title: 'Slide 1',
      rawText: 'TF-IDF formula: term frequency and inverse document frequency. Use for document weighting.',
      normalizedText: 'tf idf formula term frequency inverse document frequency use document weighting',
      tokens: ['tf', 'idf', 'formula', 'term', 'frequency', 'inverse', 'document', 'weighting'],
      keyTerms: ['tf', 'idf', 'formula'],
      pageOrSlideNumber: 1,
    }];
    const result = analyzeQuizAgainstSlides(questions, slides);
    expect(result.summary.totalQuestions).toBe(1);
    expect(result.questions[0].coverageStatus).toBe('Fully Covered');
    expect(result.questions[0].bestMatchLabel).toBe('Slide 1');
    expect(result.questions[0].bestMatchScore).toBeGreaterThan(0.4);
  });

  it('classifies not covered when there is no overlap and the question is unrelated', () => {
    const questions: ParsedQuestion[] = [{
      id: 1,
      rawText: 'Describe k-means clustering steps.',
      normalizedText: 'describe means clustering steps',
      detectedConcepts: ['clustering', 'steps'],
      cognitiveLevel: 'Understand',
    }];
    const slides: ParsedChunk[] = [{
      id: 'pptx-1',
      sourceType: 'pptx',
      chunkIndex: 1,
      label: 'Slide 1',
      title: 'Slide 1',
      rawText: 'Natural language processing concepts and definitions.',
      normalizedText: 'natural language processing concepts definitions',
      tokens: ['natural', 'language', 'processing', 'concepts', 'definitions'],
      keyTerms: ['natural', 'language'],
    }];
    const result = analyzeQuizAgainstSlides(questions, slides);
    expect(result.questions[0].coverageStatus).toBe('Low Coverage');
    expect(result.summary.lowCoverage).toBe(1);
    expect(result.summary.fullyCovered).toBe(0);
  });

  it('generates cognitive mismatch recommendation when quiz demand > slide depth', () => {
    const questions: ParsedQuestion[] = [{
      id: 1,
      rawText: 'Compare and analyze classification vs clustering scenarios.',
      normalizedText: 'compare analyze classification clustering scenarios',
      detectedConcepts: ['classification', 'clustering'],
      cognitiveLevel: 'Analyze',
    }];
    const slides: ParsedChunk[] = [{
      id: 'pptx-1',
      sourceType: 'pptx',
      chunkIndex: 1,
      label: 'Slide 1',
      title: 'Slide 1',
      rawText: 'Classification and clustering are basic definitions.',
      normalizedText: 'classification clustering basic definitions',
      tokens: ['classification', 'clustering', 'basic', 'definitions'],
      keyTerms: ['classification', 'clustering'],
    }];
    const result = analyzeQuizAgainstSlides(questions, slides);
    expect(result.recommendations.some((r) => r.type === 'Revise Quiz')).toBe(true);
  });
});
