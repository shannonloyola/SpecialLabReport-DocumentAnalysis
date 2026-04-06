import { useRef } from "react";
import { useNavigate } from "react-router";
import { AlertTriangle, CheckCircle2, FileText, Play, Presentation, RotateCcw, Upload } from "lucide-react";
import { useAnalysis } from "../context/AnalysisContext";

const STAGE_LABELS: Record<string, string> = {
  idle: "Ready to analyze",
  "reading-files": "Reading files",
  "parsing-quiz": "Parsing quiz questions",
  "parsing-reviewer": "Parsing reviewer sections",
  "computing-coverage": "Computing TF-IDF coverage scores",
  completed: "Analysis completed",
  failed: "Analysis failed",
};

const QUIZ_EXTENSIONS = [".txt", ".docx", ".pdf"];
const REVIEWER_EXTENSIONS = [".txt", ".docx", ".pdf", ".pptx"];

function hasSupportedExtension(fileName: string, extensions: string[]) {
  const lower = fileName.toLowerCase();
  return extensions.some((extension) => lower.endsWith(extension));
}

export function UploadPage() {
  const navigate = useNavigate();
  const quizRef = useRef<HTMLInputElement>(null);
  const reviewerRef = useRef<HTMLInputElement>(null);
  const {
    quizFile,
    reviewerFile,
    setQuizFile,
    setReviewerFile,
    runAnalysis,
    isAnalyzing,
    error,
    analysisStage,
    hasSavedSession,
    reset,
  } = useAnalysis();

  const quizFileError = quizFile && !hasSupportedExtension(quizFile.name, QUIZ_EXTENSIONS)
    ? "Unsupported quiz file. Use TXT, DOCX, or PDF."
    : null;
  const reviewerFileError = reviewerFile && !hasSupportedExtension(reviewerFile.name, REVIEWER_EXTENSIONS)
    ? "Unsupported reviewer file. Use PPTX, PDF, TXT, or DOCX."
    : null;
  const canAnalyze = !!quizFile && !!reviewerFile && !quizFileError && !reviewerFileError && !isAnalyzing;

  const handleAnalyze = async () => {
    const success = await runAnalysis();
    if (success) {
      navigate("/results");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <p className="text-sm font-semibold text-blue-700">Step 1: Upload files</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">ReviewMap: Assessment Coverage and Topic Gap Analyzer</h1>
          <p className="mt-3 max-w-3xl text-slate-600">
            Upload one quiz file and one reviewer or slide file. The app will extract text, compare each quiz question
            against reviewer sections using TF-IDF and cosine similarity, and show which questions are fully covered,
            partially covered, or weakly supported.
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-600">
            <span className="rounded-full bg-slate-100 px-3 py-1">Quiz: TXT, DOCX, PDF</span>
            <span className="rounded-full bg-slate-100 px-3 py-1">Reviewer: PPTX, PDF, TXT, DOCX</span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-xl bg-blue-100 p-3">
                <FileText className="h-5 w-5 text-blue-700" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">Quiz Questions File</h2>
                <p className="text-sm text-slate-500">Use a numbered quiz when possible for best parsing.</p>
              </div>
            </div>

            <input
              ref={quizRef}
              type="file"
              accept=".txt,.docx,.pdf"
              onChange={(event) => setQuizFile(event.target.files?.[0] ?? null)}
              className="hidden"
            />

            <button
              onClick={() => quizRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white hover:bg-blue-700"
            >
              <Upload className="h-4 w-4" />
              Choose Quiz File
            </button>

            <div className="mt-4">
              {quizFile ? (
                <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-green-900">{quizFile.name}</p>
                    <p className="text-sm text-green-700">{(quizFile.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">
                  No quiz file selected yet.
                </div>
              )}
              {quizFileError && <p className="mt-3 text-sm font-medium text-red-700">{quizFileError}</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-xl bg-purple-100 p-3">
                <Presentation className="h-5 w-5 text-purple-700" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">Reviewer or Slides File</h2>
                <p className="text-sm text-slate-500">PPTX works best because slide sections are easier to preserve.</p>
              </div>
            </div>

            <input
              ref={reviewerRef}
              type="file"
              accept=".txt,.docx,.pdf,.pptx"
              onChange={(event) => setReviewerFile(event.target.files?.[0] ?? null)}
              className="hidden"
            />

            <button
              onClick={() => reviewerRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 font-medium text-white hover:bg-purple-700"
            >
              <Upload className="h-4 w-4" />
              Choose Reviewer File
            </button>

            <div className="mt-4">
              {reviewerFile ? (
                <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-green-900">{reviewerFile.name}</p>
                    <p className="text-sm text-green-700">{(reviewerFile.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">
                  No reviewer file selected yet.
                </div>
              )}
              {reviewerFileError && <p className="mt-3 text-sm font-medium text-red-700">{reviewerFileError}</p>}
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-700">Current stage</p>
              <p className="text-lg font-semibold text-slate-900">{STAGE_LABELS[analysisStage]}</p>
              <p className="text-sm text-slate-500">Step 2: Analyze coverage and review results.</p>
            </div>

            <div className="flex flex-wrap gap-3">
              {hasSavedSession && (
                <button
                  onClick={() => navigate("/results")}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
                >
                  View Last Results
                </button>
              )}

              <button
                onClick={reset}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                New Analysis
              </button>

              <button
                onClick={handleAnalyze}
                disabled={!canAnalyze}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isAnalyzing ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Play className="h-4 w-4" />}
                Analyze Coverage
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {!error && !isAnalyzing && !hasSavedSession && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              Tip: use a numbered quiz and a reviewer file with clear sections or slides for the most reliable results.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
