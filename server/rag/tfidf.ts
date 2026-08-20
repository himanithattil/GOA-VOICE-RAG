import type { RagChunk, RetrievedSource } from "./types";

type IndexedDocument = {
  chunk: RagChunk;
  vector: Map<string, number>;
  norm: number;
};

const TOKEN_PATTERN = /[^\w\u00C0-\uFFFF]+/g;

export function tokenize(text: string): string[] {
  return text
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(TOKEN_PATTERN, " ")
    .split(/\s+/)
    .map(token => token.trim())
    .filter(token => token.length >= 2);
}

function frequencies(tokens: string[]): Map<string, number> {
  const values = new Map<string, number>();
  for (const token of tokens) values.set(token, (values.get(token) ?? 0) + 1);
  return values;
}

function l2Norm(vector: Map<string, number>): number {
  return Math.sqrt(Array.from(vector.values()).reduce((sum, value) => sum + value * value, 0));
}

export class TfidfIndex {
  private readonly idf: Map<string, number>;
  private readonly documents: IndexedDocument[];

  constructor(chunks: RagChunk[]) {
    const documentFrequency = new Map<string, number>();
    const tokenSets = chunks.map(chunk => {
      const terms = tokenize(`${chunk.title} ${chunk.content}`);
      for (const term of Array.from(new Set(terms))) {
        documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
      }
      return terms;
    });

    this.idf = new Map(
      Array.from(documentFrequency.entries()).map(([term, count]) => [
        term,
        Math.log((1 + chunks.length) / (1 + count)) + 1,
      ])
    );

    this.documents = chunks.map((chunk, index) => {
      const terms = tokenSets[index] ?? [];
      const counts = frequencies(terms);
      const vector = new Map<string, number>();
      for (const [term, count] of Array.from(counts.entries())) {
        vector.set(term, (count / Math.max(terms.length, 1)) * (this.idf.get(term) ?? 0));
      }
      return { chunk, vector, norm: l2Norm(vector) };
    });
  }

  search(query: string, limit = 3): RetrievedSource[] {
    const queryTokens = tokenize(query);
    const queryCounts = frequencies(queryTokens);
    const queryVector = new Map<string, number>();
    for (const [term, count] of Array.from(queryCounts.entries())) {
      const idf = this.idf.get(term);
      if (idf) queryVector.set(term, (count / Math.max(queryTokens.length, 1)) * idf);
    }

    const queryNorm = l2Norm(queryVector);
    if (queryNorm === 0) return [];

    return this.documents
      .map(document => {
        let dotProduct = 0;
        for (const [term, weight] of Array.from(queryVector.entries())) {
          dotProduct += weight * (document.vector.get(term) ?? 0);
        }
        const score = document.norm === 0 ? 0 : dotProduct / (queryNorm * document.norm);
        return {
          id: document.chunk.id,
          title: document.chunk.title,
          language: document.chunk.language,
          sourceLabel: document.chunk.sourceLabel,
          sourceUrl: document.chunk.sourceUrl,
          snippet: document.chunk.content.slice(0, 340),
          score: Number(score.toFixed(4)),
        };
      })
      .filter(result => result.score > 0)
      .sort((left, right) => right.score - left.score)
      .slice(0, limit);
  }
}
