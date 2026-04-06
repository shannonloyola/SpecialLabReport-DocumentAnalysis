import { Link } from "react-router";
import { ArrowRight, CheckCircle2, FileSearch, Files, ListChecks } from "lucide-react";

export function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 px-6 py-10 md:px-8">
      <div className="mx-auto max-w-6xl">
        <section className="rounded-3xl bg-white px-8 py-12 shadow-sm border border-slate-200">
          <div className="max-w-4xl">
            <p className="text-sm font-semibold text-blue-700">Document and text analysis project</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
              ReviewMap: Assessment Coverage and Topic Gap Analyzer
            </h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
              This app checks whether quiz questions are actually supported by uploaded reviewer or slide content.
              It uses TF-IDF and cosine similarity to compare each quiz question against reviewer sections, then
              explains which parts are fully covered, partially covered, or weakly supported.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/upload"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-6 py-3 font-medium text-white hover:bg-slate-800"
              >
                Start Analysis
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                to="/results"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3 font-medium text-slate-700 hover:bg-slate-50"
              >
                Open Latest Results
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 inline-flex rounded-xl bg-blue-100 p-3">
              <Files className="h-5 w-5 text-blue-700" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">1. Upload reviewer and quiz</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Upload a reviewer or slide file together with quiz questions. TXT, DOCX, PDF, and PPTX are supported.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 inline-flex rounded-xl bg-purple-100 p-3">
              <FileSearch className="h-5 w-5 text-purple-700" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">2. Analyze coverage</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              The app breaks the reviewer into sections, compares each question using TF-IDF and cosine similarity,
              and ranks the strongest supporting sections.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 inline-flex rounded-xl bg-green-100 p-3">
              <ListChecks className="h-5 w-5 text-green-700" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">3. Review evidence and gaps</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              See low-coverage questions first, inspect the matched terms, and review suggested topic gaps.
            </p>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-green-100 p-3">
              <CheckCircle2 className="h-5 w-5 text-green-700" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Best use case for this version</h2>
              <p className="mt-2 max-w-3xl text-slate-600">
                This version is strongest as a reviewer-to-quiz coverage checker. It is designed to support class
                presentations, reviewer packets, or lecture summaries by showing whether the quiz matches what the
                reviewer actually teaches.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
