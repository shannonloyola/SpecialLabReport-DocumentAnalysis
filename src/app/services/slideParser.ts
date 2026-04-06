import { ParsedChunk } from "../types/analysis";
import { buildParsedChunk } from "./analysisService";

function detectSourceType(rawText: string, sourceType?: ParsedChunk["sourceType"]): ParsedChunk["sourceType"] {
  if (sourceType && sourceType !== "unknown") return sourceType;
  if (/^Slide\s*\d+/im.test(rawText)) return "pptx";
  return "unknown";
}

export function parseSlides(rawText: string, sourceType?: ParsedChunk["sourceType"]): ParsedChunk[] {
  const normalized = rawText.replace(/\r/g, "").trim();
  if (!normalized) return [];

  const detectedSourceType = detectSourceType(normalized, sourceType);
  const slideBlocks = normalized
    .split(/\n\s*\n+/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (slideBlocks.some((block) => /^Slide\s*\d+/i.test(block))) {
    return slideBlocks.map((block, index) => {
      const firstLine = block.split("\n")[0].trim();
      const match = firstLine.match(/^Slide\s*(\d+):?\s*(.*)$/i);
      const slideNumber = match ? Number(match[1]) : index + 1;
      const inlineText = match?.[2]?.trim() || "";
      const remainingText = block.split("\n").slice(1).join(" ").trim();
      const combined = `${inlineText} ${remainingText}`.trim() || block;
      const label = inlineText ? `Slide ${slideNumber}: ${inlineText}` : `Slide ${slideNumber}`;

      return buildParsedChunk(combined, index + 1, label, detectedSourceType, slideNumber);
    });
  }

  const headerBlocks = normalized
    .split(/\n(?=[A-Z][^\n]{0,80}\n)/)
    .map((block) => block.trim())
    .filter(Boolean);

  const candidateBlocks = headerBlocks.length > 1 ? headerBlocks : slideBlocks;

  return candidateBlocks.map((block, index) => {
    const firstLine = block.split("\n")[0].trim();
    const label = firstLine.length <= 80 ? `Section ${index + 1}: ${firstLine}` : `Section ${index + 1}`;
    return buildParsedChunk(block, index + 1, label, detectedSourceType);
  });
}
