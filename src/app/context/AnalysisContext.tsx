import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { parseFileContent } from "../services/fileParsers";
import { parseQuizQuestions } from "../services/quizParser";
import { parseSlides } from "../services/slideParser";
import { analyzeQuizAgainstSlides, defaultAnalysisSettings } from "../services/analysisService";
import { AnalysisResult, AnalysisSession, FileMeta, ParsedChunk, ParsedQuestion } from "../types/analysis";
import { clearLatestSession, loadLatestSession, saveLatestSession } from "../services/sessionStorageService";

type AnalysisStage =
  | "idle"
  | "reading-files"
  | "parsing-quiz"
  | "parsing-reviewer"
  | "computing-coverage"
  | "completed"
  | "failed";

interface AnalysisContextValue {
  quizFile: File | null;
  reviewerFile: File | null;
  parsedQuestions: ParsedQuestion[];
  parsedChunks: ParsedChunk[];
  analysisResult: AnalysisResult | null;
  isAnalyzing: boolean;
  error: string | null;
  analysisStage: AnalysisStage;
  hasSavedSession: boolean;
  session: AnalysisSession | null;
  setQuizFile: (file: File | null) => void;
  setReviewerFile: (file: File | null) => void;
  runAnalysis: () => Promise<boolean>;
  reset: () => void;
}

const Context = createContext<AnalysisContextValue | undefined>(undefined);

function getFileMeta(file: File | null): FileMeta | null {
  if (!file) return null;
  return {
    name: file.name,
    size: file.size,
    type: file.type,
  };
}

function getReviewerSourceType(file: File): ParsedChunk["sourceType"] {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pptx")) return "pptx";
  if (name.endsWith(".pdf")) return "pdf";
  if (name.endsWith(".docx")) return "docx";
  if (name.endsWith(".txt")) return "txt";
  return "unknown";
}

function buildSession(params: {
  quizFile: File | null;
  reviewerFile: File | null;
  quizText: string;
  reviewerText: string;
  parsedQuestions: ParsedQuestion[];
  parsedChunks: ParsedChunk[];
  result: AnalysisResult;
  previousSession?: AnalysisSession | null;
}): AnalysisSession {
  const now = new Date().toISOString();

  return {
    id: params.previousSession?.id || `session-${Date.now()}`,
    createdAt: params.previousSession?.createdAt || now,
    updatedAt: now,
    status: "completed",
    quizFile: getFileMeta(params.quizFile),
    reviewerFile: getFileMeta(params.reviewerFile),
    quizText: params.quizText,
    reviewerText: params.reviewerText,
    parsedQuestions: params.parsedQuestions,
    parsedChunks: params.parsedChunks,
    result: params.result,
    settings: defaultAnalysisSettings,
  };
}

export function AnalysisProvider({ children }: { children: React.ReactNode }) {
  const [quizFile, setQuizFile] = useState<File | null>(null);
  const [reviewerFile, setReviewerFile] = useState<File | null>(null);
  const [parsedQuestions, setParsedQuestions] = useState<ParsedQuestion[]>([]);
  const [parsedChunks, setParsedChunks] = useState<ParsedChunk[]>([]);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisStage, setAnalysisStage] = useState<AnalysisStage>("idle");
  const [session, setSession] = useState<AnalysisSession | null>(null);
  const [hasSavedSession, setHasSavedSession] = useState(false);

  useEffect(() => {
    const restored = loadLatestSession();
    if (
      !restored ||
      !restored.result ||
      !Array.isArray(restored.result.questions) ||
      !Array.isArray(restored.parsedQuestions) ||
      !Array.isArray(restored.parsedChunks)
    ) {
      return;
    }

    setSession(restored);
    setParsedQuestions(restored.parsedQuestions);
    setParsedChunks(restored.parsedChunks);
    setAnalysisResult(restored.result);
    setHasSavedSession(true);
    setAnalysisStage("completed");
  }, []);

  const runAnalysis = async () => {
    setError(null);

    if (!quizFile || !reviewerFile) {
      setError("Upload both a quiz file and a reviewer/slides file before running the analysis.");
      return false;
    }

    setIsAnalyzing(true);

    try {
      setAnalysisStage("reading-files");
      const [quizText, reviewerText] = await Promise.all([parseFileContent(quizFile), parseFileContent(reviewerFile)]);

      setAnalysisStage("parsing-quiz");
      const questions = parseQuizQuestions(quizText);
      if (!questions.length) {
        throw new Error("No quiz questions were detected. Try a clearer numbered or separated quiz file.");
      }
      if (questions.every((question) => question.rawText.trim().length < 8)) {
        throw new Error("The detected quiz questions are too short to analyze reliably. Try a clearer quiz file.");
      }

      setAnalysisStage("parsing-reviewer");
      const chunks = parseSlides(reviewerText, getReviewerSourceType(reviewerFile));
      if (!chunks.length) {
        throw new Error("No reviewer sections were detected. Try a clearer PPTX, PDF, TXT, or DOCX file.");
      }

      setAnalysisStage("computing-coverage");
      const result = analyzeQuizAgainstSlides(questions, chunks, defaultAnalysisSettings);

      const warnings = [...result.parseWarnings];
      if (chunks.length === 1) {
        warnings.push("Only one reviewer section was detected, so matching may be broader than expected.");
      }
      if (questions.length === 1) {
        warnings.push("Only one quiz question was detected. If your quiz contains more, check the numbering or spacing.");
      }
      if (reviewerFile.name.toLowerCase().endsWith(".pdf")) {
        warnings.push("PDF text extraction may lose layout details such as columns or tables.");
      }
      if (reviewerText.trim().length < 100) {
        warnings.push("The reviewer text is very short, so coverage results may be less reliable.");
      }

      const finalResult = {
        ...result,
        parseWarnings: warnings,
      };

      setParsedQuestions(questions);
      setParsedChunks(chunks);
      setAnalysisResult(finalResult);

      const nextSession = buildSession({
        quizFile,
        reviewerFile,
        quizText,
        reviewerText,
        parsedQuestions: questions,
        parsedChunks: chunks,
        result: finalResult,
        previousSession: session,
      });

      setSession(nextSession);
      saveLatestSession(nextSession);
      setHasSavedSession(true);
      setAnalysisStage("completed");
      return true;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred during analysis.";
      setError(message);
      setAnalysisStage("failed");
      return false;
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setQuizFile(null);
    setReviewerFile(null);
    setParsedQuestions([]);
    setParsedChunks([]);
    setAnalysisResult(null);
    setError(null);
    setAnalysisStage("idle");
    setSession(null);
    setHasSavedSession(false);
    clearLatestSession();
  };

  const value = useMemo(
    () => ({
      quizFile,
      reviewerFile,
      parsedQuestions,
      parsedChunks,
      analysisResult,
      isAnalyzing,
      error,
      analysisStage,
      hasSavedSession,
      session,
      setQuizFile,
      setReviewerFile,
      runAnalysis,
      reset,
    }),
    [
      quizFile,
      reviewerFile,
      parsedQuestions,
      parsedChunks,
      analysisResult,
      isAnalyzing,
      error,
      analysisStage,
      hasSavedSession,
      session,
    ]
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAnalysis() {
  const ctx = useContext(Context);
  if (!ctx) {
    throw new Error("useAnalysis must be used within AnalysisProvider");
  }
  return ctx;
}
