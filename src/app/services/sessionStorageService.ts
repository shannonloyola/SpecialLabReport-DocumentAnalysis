import { AnalysisSession } from "../types/analysis";

const STORAGE_KEY = "reviewer-to-quiz-latest-session";

function isValidSession(value: unknown): value is AnalysisSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<AnalysisSession>;
  return (
    typeof session.id === "string" &&
    typeof session.createdAt === "string" &&
    typeof session.updatedAt === "string" &&
    Array.isArray(session.parsedQuestions) &&
    Array.isArray(session.parsedChunks) &&
    typeof session.settings === "object"
  );
}

export function saveLatestSession(session: AnalysisSession) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage failures so the app can still function normally.
  }
}

export function loadLatestSession(): AnalysisSession | null {
  if (typeof window === "undefined") return null;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!isValidSession(parsed)) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function clearLatestSession() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures during reset.
  }
}
