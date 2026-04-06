import { Link, Navigate, useParams } from "react-router";
import { ArrowLeft, FileSearch, Lightbulb, ListChecks } from "lucide-react";
import { useAnalysis } from "../context/AnalysisContext";

function StatusPill({ status }: { status: string }) {
  const styles =
    status === "Fully Covered"
      ? "bg-green-100 text-green-800"
      : status === "Partially Covered"
      ? "bg-amber-100 text-amber-800"
      : "bg-red-100 text-red-800";

  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${styles}`}>{status}</span>;
}

export function QuestionDetailPage() {
  const { id } = useParams();
  const { analysisResult } = useAnalysis();

  if (!analysisResult) {
    return <Navigate to="/results" replace />;
  }

  const numericId = Number(id);
  if (!Number.isFinite(numericId)) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 md:p-8">
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Question not found</h1>
          <p className="mt-3 text-slate-600">The requested question link is invalid.</p>
          <Link to="/results" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800">
            <ArrowLeft className="h-4 w-4" />
            Back to results
          </Link>
        </div>
      </div>
    );
  }
  const question = analysisResult.questions.find((item) => item.questionId === numericId);
  if (!question) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 md:p-8">
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Question not found</h1>
          <p className="mt-3 text-slate-600">
            This question is not available in the current session. Start from the results page to open a valid question.
          </p>
          <Link to="/results" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800">
            <ArrowLeft className="h-4 w-4" />
            Back to results
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="mx-auto max-w-5xl">
        <Link to="/results" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          Back to results
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-sm font-semibold text-blue-700">Step 4: Question details</p>
              <h1 className="mt-2 text-2xl font-bold text-slate-900">Question {question.questionId}</h1>
              <p className="mt-3 break-words text-slate-700">{question.questionText}</p>
            </div>
            <div className="flex flex-col gap-3">
              <StatusPill status={question.coverageStatus} />
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                Confidence: {question.confidenceLevel}
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700">
              Best reviewer section: {question.bestMatchLabel}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
              Match score: {(question.bestMatchScore * 100).toFixed(0)}%
            </span>
            <span className="rounded-full bg-purple-50 px-3 py-1 text-purple-700">
              Question level: {question.cognitiveLevel}
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-blue-600" />
                <h2 className="text-xl font-semibold text-slate-900">Top Reviewer Matches</h2>
              </div>
              <div className="mt-4 space-y-4">
                {question.topMatches.length > 0 ? question.topMatches.map((match, index) => (
                  <div key={match.chunkId} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium text-slate-900">
                          {index + 1}. {match.chunkLabel}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">{match.preview}...</p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                        {(match.score * 100).toFixed(0)}%
                      </span>
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Matched terms</p>
                        <p className="mt-1 text-sm text-green-700">
                          {match.matchedTerms.length > 0 ? match.matchedTerms.join(", ") : "No strong shared terms detected."}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Missing terms</p>
                        <p className="mt-1 text-sm text-red-700">
                          {match.missingTerms.length > 0 ? match.missingTerms.join(", ") : "No major missing terms for this match."}
                        </p>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                    No reviewer matches were stored for this question.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <ListChecks className="h-5 w-5 text-slate-700" />
                <h2 className="text-xl font-semibold text-slate-900">Why This Status Was Assigned</h2>
              </div>
              <p className="mt-4 leading-7 text-slate-700">{question.coverageReason}</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Matched Concepts</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {question.matchedTerms.length > 0 ? (
                  question.matchedTerms.map((term) => (
                    <span key={term} className="rounded-full bg-green-50 px-3 py-1 text-sm text-green-700">
                      {term}
                    </span>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No strong shared terms were found.</p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Missing Support</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {question.missingTerms.length > 0 ? (
                  question.missingTerms.map((term) => (
                    <span key={term} className="rounded-full bg-red-50 px-3 py-1 text-sm text-red-700">
                      {term}
                    </span>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No major missing terms were detected for the best match.</p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-amber-700" />
                <h2 className="text-xl font-semibold text-amber-900">Recommendation</h2>
              </div>
              <p className="mt-4 text-amber-900">{question.recommendation}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
