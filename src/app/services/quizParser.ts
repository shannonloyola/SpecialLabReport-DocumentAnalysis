import { ParsedQuestion } from "../types/analysis";
import { buildParsedQuestion } from "./analysisService";

const QUESTION_START_PATTERN = /^\s*(\d+)[.):-]?\s+(.*)$/;

export function parseQuizQuestions(rawText: string): ParsedQuestion[] {
  const normalized = rawText.replace(/\r/g, "");
  const lines = normalized.split("\n");
  const collected: string[] = [];
  let current = "";

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      if (current) {
        current += "\n";
      }
      return;
    }

    if (QUESTION_START_PATTERN.test(trimmed)) {
      if (current.trim()) {
        collected.push(current.trim());
      }
      current = trimmed.replace(QUESTION_START_PATTERN, "$2").trim();
      return;
    }

    if (current) {
      current += ` ${trimmed}`;
    }
  });

  if (current.trim()) {
    collected.push(current.trim());
  }

  const fallbackBlocks = normalized
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  const sourceBlocks = collected.length > 0 ? collected : fallbackBlocks;
  return sourceBlocks.map((block, index) => buildParsedQuestion(block, index + 1));
}
