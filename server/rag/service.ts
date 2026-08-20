import { nanoid } from "nanoid";
import * as db from "../db";
import { DEFAULT_KNOWLEDGE_SEED } from "./seed";
import { OFFLINE_MSMARCO_XI_CORPUS } from "./offlineCorpus";
import { TfidfIndex } from "./tfidf";
import {
  type RagChunk,
  type RetrievedSource,
  type SupportedLanguage,
} from "./types";

const RETRIEVAL_LIMIT_MS = 180;
const RELEVANCE_THRESHOLD = 0.055;
const OFFLINE_MODE = process.env.RAG_OFFLINE_MODE !== "false";

const fallbackAnswer: Record<SupportedLanguage, string> = {
  English:
    "I don’t have enough relevant material in the current knowledge base to answer that safely.",
  Hindi:
    "वर्तमान ज्ञान-संग्रह में इस प्रश्न का सुरक्षित उत्तर देने के लिए पर्याप्त प्रासंगिक सामग्री नहीं है।",
  Gujarati:
    "હાલના જ્ઞાન-સંગ્રહમાં આ પ્રશ્નનો સુરક્ષિત જવાબ આપવા માટે પૂરતી સંબંધિત માહિતી નથી.",
};

const latencyAnswer: Record<SupportedLanguage, string> = {
  English:
    "The retrieval latency guardrail was exceeded, so a normal answer was not generated. Please try again.",
  Hindi:
    "रीट्रीवल विलंब-सीमा पार हो गई, इसलिए सामान्य उत्तर तैयार नहीं किया गया। कृपया फिर से प्रयास करें।",
  Gujarati:
    "રીટ્રીવલ વિલંબ-મર્યાદા વટાઈ ગઈ, તેથી સામાન્ય જવાબ બનાવાયો નથી. કૃપા કરીને ફરી પ્રયાસ કરો.",
};

function toRagChunks(chunks: Array<{ id: string; title: string; content: string; language: SupportedLanguage; sourceLabel: string; sourceUrl?: string | null }>): RagChunk[] {
  return chunks.map(chunk => ({
    id: chunk.id,
    title: chunk.title,
    content: chunk.content,
    language: chunk.language,
    sourceLabel: chunk.sourceLabel,
    sourceUrl: chunk.sourceUrl ?? null,
  }));
}

let index = new TfidfIndex(OFFLINE_MODE ? OFFLINE_MSMARCO_XI_CORPUS : toRagChunks(DEFAULT_KNOWLEDGE_SEED));
let lastIndexRefresh = new Date(0);

export async function seedKnowledgeBaseIfEmpty(): Promise<void> {
  const existing = await db.listKnowledgeChunks();
  if (existing.length > 0) return;
  for (const seed of DEFAULT_KNOWLEDGE_SEED) {
    await db.createKnowledgeChunk(seed);
  }
}

export async function refreshRagIndex(): Promise<number> {
  if (OFFLINE_MODE) {
    index = new TfidfIndex(OFFLINE_MSMARCO_XI_CORPUS);
    lastIndexRefresh = new Date();
    return lastIndexRefresh.getTime();
  }
  try {
    await seedKnowledgeBaseIfEmpty();
    const chunks = await db.listActiveKnowledgeChunks();
    if (chunks.length > 0) index = new TfidfIndex(toRagChunks(chunks));
    lastIndexRefresh = new Date();
  } catch (error) {
    // The static official seed keeps the app usable before the first migration.
    console.warn("[RAG] Database index warm-up skipped:", error);
  }
  return lastIndexRefresh.getTime();
}

// Triggered as this module is loaded by the server router, which warms the
// in-memory index at startup. Errors are handled above to preserve availability.
void refreshRagIndex();

function answerFromTopSource(source: RetrievedSource, language: SupportedLanguage): string | null {
  const label = language === "English" ? "Answer:" : language === "Hindi" ? "उत्तर:" : "જવાબ:";
  const boundary = language === "English" ? "Selected supporting passage:" : language === "Hindi" ? "चयनित सहायक अंश:" : "પસંદ કરેલો આધાર અંશ:";
  const afterLabel = source.snippet.split(label)[1];
  if (!afterLabel) return null;
  const answer = afterLabel.split(boundary)[0]?.trim();
  return answer && answer.length > 1 ? answer.slice(0, 500) : null;
}

export function previewQuestion({
  question,
  language,
}: {
  question: string;
  language: SupportedLanguage;
}) {
  const startedAt = performance.now();
  const sources = index.search(question, 3);
  const retrieval_ms = Number((performance.now() - startedAt).toFixed(3));
  const latencyExceeded = retrieval_ms > RETRIEVAL_LIMIT_MS;
  const relevant = (sources[0]?.score ?? 0) >= RELEVANCE_THRESHOLD;

  if (latencyExceeded) {
    return {
      question,
      answer: latencyAnswer[language],
      sources,
      retrieval_ms,
      llm_ms: 0,
      total_ms: retrieval_ms,
      latencyExceeded: true,
      guardrail: "latency_exceeded" as const,
      answerMode: "retrieval_guardrail" as const,
    };
  }

  if (!relevant) {
    return {
      question,
      answer: fallbackAnswer[language],
      sources,
      retrieval_ms,
      llm_ms: 0,
      total_ms: retrieval_ms,
      latencyExceeded: false,
      guardrail: "insufficient_context" as const,
      answerMode: "insufficient_context" as const,
    };
  }

  return {
    question,
    answer: answerFromTopSource(sources[0]!, language) ?? fallbackAnswer[language],
    sources,
    retrieval_ms,
    llm_ms: 0,
    total_ms: retrieval_ms,
    latencyExceeded: false,
    guardrail: "source_backed_preview" as const,
    answerMode: "instant_source" as const,
  };
}

export function createChunkId() {
  return `chunk-${nanoid(20)}`;
}

export const RAG_LATENCY_LIMIT_MS = RETRIEVAL_LIMIT_MS;
