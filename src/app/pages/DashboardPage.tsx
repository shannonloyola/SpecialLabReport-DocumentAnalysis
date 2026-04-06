import { Link } from "react-router";
import { AlertTriangle, ArrowRight, CheckCircle2, FileSearch, Lightbulb, ListChecks } from "lucide-react";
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

export function DashboardPage() {
  const { analysisResult, session } = useAnalysis();

  if (!analysisResult) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 md:p-8">
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold text-blue-700">Step 3: Results</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">No analysis results yet</h1>
          <p className="mt-3 text-slate-600">
            Upload a quiz file and a reviewer file first, then run the coverage analysis.
          </p>
          <div className="mt-6">
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-slate-800"
            >
              Go to Upload
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const questionPriority = {
    "Low Coverage": 0,
    "Partially Covered": 1,
    "Fully Covered": 2,
  } as const;

  const lowCoverageQuestions = analysisResult.questions.filter((question) => question.coverageStatus !== "Fully Covered");
  const topRecommendations = analysisResult.recommendations.slice(0, 5);
  const topConceptGaps = analysisResult.conceptCoverage.filter((concept) => concept.gap > 0).slice(0, 5);
  const orderedQuestions = [...analysisResult.questions].sort((a, b) => {
    const byStatus = questionPriority[a.coverageStatus] - questionPriority[b.coverageStatus];
    if (byStatus !== 0) return byStatus;
    return a.bestMatchScore - b.bestMatchScore;
  });

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-blue-700">Step 3: Results</p>
          <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Coverage Results</h1>
              <p className="mt-2 max-w-3xl text-slate-600">
                These results compare each quiz question against the uploaded reviewer sections using TF-IDF vectors
                and cosine similarity scores.
              </p>
              {session && (
                <p className="mt-3 text-sm text-slate-500">
                  Latest session updated {new Date(session.updatedAt).toLocaleString()}.
                </p>
              )}
            </div>
            <div className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">
              <p className="font-medium text-slate-900">Overall coverage score</p>
              <p className="text-2xl font-bold">{analysisResult.summary.overallCoverageScore}%</p>
            </div>
          </div>
        </div>

        {analysisResult.parseWarnings.length > 0 && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-700" />
              <div>
                <h2 className="font-semibold text-amber-900">Parsing notes</h2>
                <ul className="mt-2 space-y-1 text-sm text-amber-800">
                  {analysisResult.parseWarnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Questions</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{analysisResult.summary.totalQuestions}</p>
          </div>
          <div className="rounded-2xl border border-green-200 bg-green-50 p-5 shadow-sm">
            <p className="text-sm text-green-700">Fully Covered</p>
            <p className="mt-2 text-3xl font-bold text-green-900">{analysisResult.summary.fullyCovered}</p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <p className="text-sm text-amber-700">Partially Covered</p>
            <p className="mt-2 text-3xl font-bold text-amber-900">{analysisResult.summary.partiallyCovered}</p>
          </div>
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 shadow-sm">
            <p className="text-sm text-red-700">Low Coverage</p>
            <p className="mt-2 text-3xl font-bold text-red-900">{analysisResult.summary.lowCoverage}</p>
          </div>
        </div>

        {analysisResult.summary.totalQuestions === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">No questions were analyzed</h2>
            <p className="mt-2 text-slate-600">
              Try a clearer numbered quiz or check whether the uploaded files contain readable text.
            </p>
          </div>
        ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-blue-600" />
                <h2 className="text-xl font-semibold text-slate-900">Biggest Topic Gaps</h2>
              </div>
              <div className="mt-4 space-y-3">
                {topConceptGaps.length > 0 ? (
                  topConceptGaps.map((concept) => (
                    <div key={concept.concept} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium text-slate-900">{concept.concept}</p>
                        <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                          Coverage {concept.coverageScore}%
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">
                        Reviewer emphasis: {concept.reviewerFrequency} | Quiz presence: {concept.quizFrequency}
                      </p>
                      {concept.supportingChunkLabels.length > 0 && (
                        <p className="mt-2 text-sm text-slate-500">
                          Seen in: {concept.supportingChunkLabels.join(", ")}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                    No major topic gap was detected between the reviewer and the quiz.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-6">
              <div className="flex items-center gap-2">
                <ListChecks className="h-5 w-5 text-slate-700" />
                <h2 className="text-xl font-semibold text-slate-900">Question Coverage</h2>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                Start with low-coverage questions first. Open a question to inspect the matched reviewer sections and terms.
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              {orderedQuestions.map((question) => (
                <div key={question.questionId} className="p-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-3">
                        <span className="rounded-lg bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
                          Q{question.questionId}
                        </span>
                        <StatusPill status={question.coverageStatus} />
                        <span className="text-sm text-slate-500">Confidence: {question.confidenceLevel}</span>
                      </div>
                      <p className="break-words font-medium text-slate-900">{question.questionText}</p>
                      <div className="mt-3 flex flex-wrap gap-2 text-sm">
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700">
                          Best match: {question.bestMatchLabel}
                        </span>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
                          Score: {(question.bestMatchScore * 100).toFixed(0)}%
                        </span>
                        {question.matchedTerms.length > 0 && (
                          <span className="rounded-full bg-green-50 px-3 py-1 text-green-700">
                            Matched terms: {question.matchedTerms.slice(0, 4).join(", ")}
                          </span>
                        )}
                      </div>
                    </div>

                    <Link
                      to={`/question/${question.questionId}`}
                      className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Review Details
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-amber-600" />
                <h2 className="text-xl font-semibold text-slate-900">Recommendation Summary</h2>
              </div>
              <div className="mt-4 space-y-3">
                {topRecommendations.length > 0 ? (
                  topRecommendations.map((recommendation) => (
                    <div key={recommendation.id} className="rounded-xl border border-slate-200 p-4">
                      <p className="font-medium text-slate-900">{recommendation.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{recommendation.description}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                    All questions are well supported by the uploaded reviewer content.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-blue-600" />
                <h2 className="text-xl font-semibold text-slate-900">Suggested Question Topics</h2>
              </div>
              <div className="mt-4 space-y-3">
                {analysisResult.suggestedQuestions.length > 0 ? (
                  analysisResult.suggestedQuestions.map((suggestion) => (
                    <div key={suggestion.id} className="rounded-xl border border-slate-200 p-4">
                      <p className="font-medium text-slate-900">{suggestion.suggestedStem}</p>
                      <p className="mt-1 text-sm text-slate-600">{suggestion.rationale}</p>
                      <p className="mt-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                        Recommended level: {suggestion.recommendedCognitiveLevel}
                      </p>
                      {suggestion.supportingChunkLabels.length > 0 && (
                        <p className="mt-1 text-sm text-slate-500">
                          Based on: {suggestion.supportingChunkLabels.join(", ")}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                    No missing topic suggestions were generated from this session.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <h2 className="text-xl font-semibold text-slate-900">Where to Start</h2>
              </div>
              <div className="mt-4 text-sm text-slate-600">
                {lowCoverageQuestions.length > 0 ? (
                  <p>
                    Start with {lowCoverageQuestions.length} low-coverage or partially covered question
                    {lowCoverageQuestions.length > 1 ? "s" : ""}. These will give you the clearest reviewer gaps to discuss.
                  </p>
                ) : (
                  <p>The current quiz appears well aligned with the reviewer content.</p>
                )}
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
