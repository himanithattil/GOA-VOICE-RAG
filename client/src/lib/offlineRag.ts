import { SUPPLIED_LONG_DOCUMENTS } from "@/lib/generatedSuppliedCorpus";

export type OfflineLanguage = "English" | "Hindi" | "Gujarati";

type CorpusRow = readonly [id: string, language: OfflineLanguage, question: string, answer: string];
type CuratedSourceRow = {
  id: string;
  language: OfflineLanguage;
  title: string;
  question: string;
  answer: string;
  sourceLabel: string;
  sourceUrl: string;
};

export type OfflineSource = {
  id: string;
  title: string;
  language: OfflineLanguage;
  sourceLabel: string;
  sourceUrl: string | null;
  query: string;
  snippet: string;
  score: number;
  answer: string;
  documentText?: string;
};

export type OfflineTelemetry = {
  profile: "local_tfidf_extractive";
  languageRouting_ms: number;
  preRetrievalGuardrail_ms: number;
  lexicalRetrieval_ms: number;
  groundedExtraction_ms: number;
  total_ms: number;
  sourceCount: number;
};

export type OfflineAnswer = {
  question: string;
  answer: string;
  sources: Omit<OfflineSource, "answer" | "query">[];
  retrieval_ms: number;
  llm_ms: number;
  total_ms: number;
  latencyExceeded: boolean;
  guardrail: "source_backed_preview" | "insufficient_context" | "latency_exceeded" | "pre_retrieval_safety";
  answerMode: "instant_source" | "document_extractive" | "insufficient_context" | "retrieval_guardrail" | "guardrail_refusal";
  telemetry: OfflineTelemetry;
};

const RETRIEVAL_LIMIT_MS = 180;
const RELEVANCE_THRESHOLD = 0.055;
const SOURCE_URL = "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI";
const SOURCE_LABEL = "AI4Bharat MSMARCO-XI offline subset (18 records)";
const SUPPLIED_SOURCE_LABEL = "User-supplied multilingual long-document corpus";
const SUPPLIED_SOURCE_URL = "https://drive.google.com/drive/folders/1jcm7ALsYc9yrOgEinvzxXsTHftZ7W19c?usp=sharing";
const TOKEN_PATTERN = /[^\w\u00C0-\uFFFF]+/g;
const PROMPT_INJECTION_PATTERN = /(ignore\s+(all\s+)?(previous|prior)\s+instructions?|system\s+prompt|jailbreak|disregard\s+(all\s+)?(previous|prior))/i;
const UNSUPPORTED_INTENT_PATTERN = /\b(write|compose|create)\s+(a\s+)?(poem|story|roleplay)|\bpretend\s+to\s+be\b/i;
const STOP_WORDS: Record<OfflineLanguage, Set<string>> = {
  English: new Set(["a", "an", "and", "are", "at", "by", "does", "did", "do", "for", "from", "how", "in", "is", "of", "on", "or", "the", "to", "was", "what", "when", "where", "which", "who", "why", "with"]),
  Hindi: new Set(["का", "की", "के", "को", "क्या", "क्यों", "कितनी", "कितना", "ने", "पर", "में", "यह", "है", "से", "और", "या"]),
  Gujarati: new Set(["અને", "એ", "એના", "કઈ", "કેટલી", "કેટલો", "કે", "છે", "નું", "ને", "માં", "શા", "શું", "થી", "તે", "ના", "ની", "નો", "પ્રશ્ન"]),
};

const rows: CorpusRow[] = [
  ["msmarco-en-1102432", "English", "what is a corporation", "A corporation is a company or group of people authorized to act as a single entity and recognized as such in law."],
  ["msmarco-en-1102431", "English", "why did rachel carson write an obligation to endure", "Rachel Carson wrote The Obligation to Endure because she believed efforts to eliminate unwanted insects and weeds were causing environmental pollution and further problems."],
  ["msmarco-en-205107", "English", "honesty or integrity definition", "Honesty is the condition of being honest. Integrity is a person’s value and morals in relation to honesty."],
  ["msmarco-en-300122", "English", "how many women did frank gifford marry", "Frank Gifford married three women."],
  ["msmarco-en-233826", "English", "how fast does an eagle travel", "An eagle travels 30 to 55 miles per hour."],
  ["msmarco-en-1090355", "English", "stubhub toll free number", "The StubHub toll-free number is 866-788-2482."],
  ["msmarco-hi-1102432", "Hindi", "कॉर्पोरेशन क्या है", "निगम एक कंपनी या लोगों का समूह होता है जो एक एकल इकाई के रूप में कार्य करने के लिए अधिकृत होता है और कानून में मान्यता प्राप्त होता है।"],
  ["msmarco-hi-1102431", "Hindi", "रेचल कार्सन ने द ऑब्लिगेशन टू एंड्योर क्यों लिखा", "रेचल कार्सन ने यह लिखा क्योंकि उनका मानना था कि कीड़ों और खरपतवारों को खत्म करने के प्रयास पर्यावरण को प्रदूषित करके अधिक समस्याएं पैदा कर रहे थे।"],
  ["msmarco-hi-205107", "Hindi", "ईमानदारी या सच्चाई की परिभाषा", "ईमानदारी ईमानदार होने की स्थिति है। निष्ठा ईमानदारी के संबंध में व्यक्ति का मूल्य और नैतिकता है।"],
  ["msmarco-hi-300122", "Hindi", "फ्रैंक गिफोर्ड ने कितनी महिलाओं से शादी की", "फ्रैंक गिफोर्ड ने तीन महिलाओं से शादी की।"],
  ["msmarco-hi-233826", "Hindi", "बाज़ कितनी तेजी से यात्रा करता है", "बाज़ 30 से 55 मील प्रति घंटे की रफ्तार से यात्रा करता है।"],
  ["msmarco-hi-1090355", "Hindi", "स्टबहब टोल फ्री नंबर", "स्टबहब का टोल मुक्त नंबर 866-788-2482 है।"],
  ["msmarco-gu-1102432", "Gujarati", "કોર્પોરેશન શું છે", "કોર્પોરેશન એ કંપની અથવા લોકોનો જૂથ છે જેને એક એકમ તરીકે કાર્ય કરવાની કાયદેસર માન્યતા હોય છે."],
  ["msmarco-gu-1102431", "Gujarati", "રશેલ કાર્સને ધ ઓબ્લિગેશન ટુ એન્ડ્યોર શા માટે લખ્યું", "રશેલ કાર્સને લખ્યું કારણ કે જંતુઓ અને નીંદણને નાબૂદ કરવાના પ્રયાસો પર્યાવરણને પ્રદૂષિત કરીને વધુ સમસ્યાઓ ઊભી કરી રહ્યા હતા."],
  ["msmarco-gu-205107", "Gujarati", "પ્રામાણિકતા અથવા સત્યનિષ્ઠાની વ્યાખ્યા", "પ્રામાણિકતા એટલે પ્રામાણિક હોવાની સ્થિતિ. અખંડિતતા એટલે પ્રામાણિકતા સંબંધિત વ્યક્તિનું મૂલ્ય અને નૈતિકતા."],
  ["msmarco-gu-300122", "Gujarati", "ફ્રેન્ક ગિફોર્ડે કેટલી સ્ત્રીઓ સાથે લગ્ન કર્યા હતા", "ફ્રેન્ક ગિફોર્ડે ત્રણ સ્ત્રીઓ સાથે લગ્ન કર્યા હતા."],
  ["msmarco-gu-233826", "Gujarati", "ગરુડ કેટલી ઝડપથી મુસાફરી કરે છે", "ગરુડ 30 થી 55 માઇલ પ્રતિ કલાકની ઝડપે મુસાફરી કરે છે."],
  ["msmarco-gu-1090355", "Gujarati", "સ્ટબહબ ટોલ ફ્રી નંબર", "સ્ટબહબનો ટોલ મુક્ત નંબર 866-788-2482 છે."],
];

const curatedCurrentAffairsRows: CuratedSourceRow[] = [
  {
    id: "official-en-prime-minister-india",
    language: "English",
    title: "Prime Minister of India",
    question: "who is the prime minister of india current prime minister india",
    answer: "Narendra Modi is the Prime Minister of India. The official PM India website states that he was sworn in as India’s Prime Minister for the third time on 9 June 2024.",
    sourceLabel: "Prime Minister of India — official website",
    sourceUrl: "https://www.pmindia.gov.in/en/",
  },
  {
    id: "official-hi-prime-minister-india",
    language: "Hindi",
    title: "भारत के प्रधानमंत्री",
    question: "भारत के प्रधानमंत्री कौन हैं भारत के वर्तमान प्रधानमंत्री कौन हैं",
    answer: "नरेन्द्र मोदी भारत के प्रधानमंत्री हैं। आधिकारिक PM India वेबसाइट के अनुसार, उन्होंने 9 जून 2024 को तीसरी बार भारत के प्रधानमंत्री पद की शपथ ली।",
    sourceLabel: "प्रधानमंत्री भारत — आधिकारिक वेबसाइट",
    sourceUrl: "https://www.pmindia.gov.in/hi/",
  },
  {
    id: "official-gu-prime-minister-india",
    language: "Gujarati",
    title: "ભારતના વડાપ્રધાન",
    question: "ભારતના વડાપ્રધાન કોણ છે ભારતના વર્તમાન વડાપ્રધાન કોણ છે",
    answer: "નરેન્દ્ર મોદી ભારતના વડાપ્રધાન છે. સત્તાવાર PM India વેબસાઇટ મુજબ, તેમણે 9 જૂન 2024એ ત્રીજી વખત ભારતના વડાપ્રધાન તરીકે શપથ લીધી.",
    sourceLabel: "ભારતના વડાપ્રધાન — સત્તાવાર વેબસાઇટ",
    sourceUrl: "https://www.pmindia.gov.in/",
  },
];

const labels: Record<OfflineLanguage, { question: string; answer: string; passage: string }> = {
  English: { question: "Question", answer: "Answer", passage: "Selected supporting passage" },
  Hindi: { question: "प्रश्न", answer: "उत्तर", passage: "चयनित सहायक अंश" },
  Gujarati: { question: "પ્રશ્ન", answer: "જવાબ", passage: "પસંદ કરેલો આધાર અંશ" },
};

const fallbackAnswer: Record<OfflineLanguage, string> = {
  English: "I don’t have enough relevant material in the current knowledge base to answer that safely.",
  Hindi: "वर्तमान ज्ञान-संग्रह में इस प्रश्न का सुरक्षित उत्तर देने के लिए पर्याप्त प्रासंगिक सामग्री नहीं है।",
  Gujarati: "હાલના જ્ઞાન-સંગ્રહમાં આ પ્રશ્નનો સુરક્ષિત જવાબ આપવા માટે પૂરતી સંબંધિત માહિતી નથી.",
};

const latencyAnswer: Record<OfflineLanguage, string> = {
  English: "The retrieval latency guardrail was exceeded, so a normal answer was not generated. Please try again.",
  Hindi: "रीट्रीवल विलंब-सीमा पार हो गई, इसलिए सामान्य उत्तर तैयार नहीं किया गया। कृपया फिर से प्रयास करें।",
  Gujarati: "રીટ્રીવલ વિલંબ-મર્યાદા વટાઈ ગઈ, તેથી સામાન્ય જવાબ બનાવાયો નથી. કૃપા કરીને ફરી પ્રયાસ કરો.",
};

function tokenize(text: string, language: OfflineLanguage): string[] {
  return text
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(TOKEN_PATTERN, " ")
    .split(/\s+/)
    .map(token => token.trim())
    .filter(token => token.length >= 2 && !STOP_WORDS[language].has(token));
}

function frequencies(tokens: string[]): Map<string, number> {
  const values = new Map<string, number>();
  for (const token of tokens) values.set(token, (values.get(token) ?? 0) + 1);
  return values;
}

function l2Norm(vector: Map<string, number>): number {
  return Math.sqrt(Array.from(vector.values()).reduce((sum, value) => sum + value * value, 0));
}

type IndexedDocument = { source: OfflineSource; queryTerms: string[]; vector: Map<string, number>; norm: number };
type SearchResult = OfflineSource & { matchedTerms: number };

class BrowserTfidfIndex {
  private readonly idf: Map<string, number>;
  private readonly documents: IndexedDocument[];

  constructor(sources: OfflineSource[], private readonly language: OfflineLanguage) {
    const documentFrequency = new Map<string, number>();
    const tokenSets = sources.map(source => {
      // Only questions enter the retrieval index. Indexing answer prose made generic
      // words such as “is” and “the” look relevant to unrelated factual questions.
      const terms = tokenize(source.query, this.language);
      for (const term of Array.from(new Set(terms))) documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
      return terms;
    });
    this.idf = new Map(Array.from(documentFrequency.entries()).map(([term, count]) => [term, Math.log((1 + sources.length) / (1 + count)) + 1]));
    this.documents = sources.map((source, index) => {
      const terms = tokenSets[index] ?? [];
      const counts = frequencies(terms);
      const vector = new Map<string, number>();
      for (const [term, count] of Array.from(counts.entries())) vector.set(term, (count / Math.max(terms.length, 1)) * (this.idf.get(term) ?? 0));
      return { source, queryTerms: terms, vector, norm: l2Norm(vector) };
    });
  }

  search(question: string, limit = 3): SearchResult[] {
    const terms = tokenize(question, this.language);
    const counts = frequencies(terms);
    const queryVector = new Map<string, number>();
    for (const [term, count] of Array.from(counts.entries())) {
      const idf = this.idf.get(term);
      if (idf) queryVector.set(term, (count / Math.max(terms.length, 1)) * idf);
    }
    const queryNorm = l2Norm(queryVector);
    if (queryNorm === 0) return [];
    return this.documents
      .map(document => {
        let dotProduct = 0;
        for (const [term, weight] of Array.from(queryVector.entries())) dotProduct += weight * (document.vector.get(term) ?? 0);
        const score = document.norm === 0 ? 0 : dotProduct / (queryNorm * document.norm);
        const matchedTerms = terms.filter(term => document.queryTerms.includes(term)).length;
        return { ...document.source, score: Number(score.toFixed(4)), matchedTerms };
      })
      .filter(source => source.score > 0)
      .sort((left, right) => right.score - left.score)
      .slice(0, limit);
  }
}

const sources: OfflineSource[] = rows.map(([id, language, question, answer]) => {
  const label = labels[language];
  return {
    id,
    language,
    title: `MSMARCO-XI ${language} Q&A #${id.split("-").at(-1)}`,
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    answer,
    query: question,
    score: 0,
    snippet: `${label.question}: ${question}\n\n${label.answer}: ${answer}\n\n${label.passage}: ${answer}\n\nMSMARCO-XI offline metadata — bundled corpus; source: eng_Latn; target language: ${language}.`.slice(0, 340),
  };
});

const curatedCurrentAffairsSources: OfflineSource[] = curatedCurrentAffairsRows.map(row => ({
  id: row.id,
  language: row.language,
  title: row.title,
  sourceLabel: row.sourceLabel,
  sourceUrl: row.sourceUrl,
  answer: row.answer,
  query: row.question,
  score: 0,
  snippet: `${row.question}\n\n${row.answer}`.slice(0, 340),
}));

sources.push(...curatedCurrentAffairsSources);

const suppliedDocumentSources: OfflineSource[] = SUPPLIED_LONG_DOCUMENTS.map(document => ({
  id: document.id,
  language: document.language,
  title: document.title,
  sourceLabel: SUPPLIED_SOURCE_LABEL,
  sourceUrl: SUPPLIED_SOURCE_URL,
  answer: document.paragraphs[0] ?? document.text,
  query: `${document.title} ${document.topic}`,
  score: 0,
  documentText: document.text,
  snippet: `${document.text}\n\nTopic: ${document.topic}`.slice(0, 340),
}));

const indexes: Record<OfflineLanguage, BrowserTfidfIndex> = {
  English: new BrowserTfidfIndex(sources.filter(source => source.language === "English"), "English"),
  Hindi: new BrowserTfidfIndex(sources.filter(source => source.language === "Hindi"), "Hindi"),
  Gujarati: new BrowserTfidfIndex(sources.filter(source => source.language === "Gujarati"), "Gujarati"),
};

const suppliedDocumentIndexes: Record<OfflineLanguage, BrowserTfidfIndex> = {
  English: new BrowserTfidfIndex(suppliedDocumentSources.filter(source => source.language === "English"), "English"),
  Hindi: new BrowserTfidfIndex(suppliedDocumentSources.filter(source => source.language === "Hindi"), "Hindi"),
  Gujarati: new BrowserTfidfIndex(suppliedDocumentSources.filter(source => source.language === "Gujarati"), "Gujarati"),
};

function requiredMatches(question: string, language: OfflineLanguage): number {
  return Math.min(2, new Set(tokenize(question, language)).size);
}

function isRelevant(result: SearchResult | undefined, requiredTerms: number): boolean {
  return (result?.score ?? 0) >= RELEVANCE_THRESHOLD && (result?.matchedTerms ?? 0) >= requiredTerms;
}

function extractGroundedSentences(text: string, question: string, language: OfflineLanguage): string | null {
  const questionTerms = new Set(tokenize(question, language));
  const sentences = text
    .split(/(?<=[.!?।])\s+/)
    .map(sentence => sentence.trim())
    .filter(sentence => sentence.length > 20);
  const candidates = sentences
    .map((sentence, position) => ({
      sentence,
      position,
      overlap: tokenize(sentence, language).filter(term => questionTerms.has(term)).length,
    }))
    .filter(candidate => candidate.overlap > 0)
    .sort((left, right) => right.overlap - left.overlap || left.position - right.position)
    .slice(0, 2)
    .sort((left, right) => left.position - right.position)
    .map(candidate => candidate.sentence);
  return candidates.length ? candidates.join(" ").slice(0, 600) : null;
}

function makeTelemetry(input: Omit<OfflineTelemetry, "profile">): OfflineTelemetry {
  return { profile: "local_tfidf_extractive", ...input };
}

export function previewOfflineQuestion({ question, language }: { question: string; language: OfflineLanguage }): OfflineAnswer {
  const startedAt = performance.now();
  const routingStartedAt = performance.now();
  const resolvedLanguage = language;
  const languageRouting_ms = Number((performance.now() - routingStartedAt).toFixed(3));
  const guardrailStartedAt = performance.now();
  const blocked = PROMPT_INJECTION_PATTERN.test(question) || UNSUPPORTED_INTENT_PATTERN.test(question);
  const preRetrievalGuardrail_ms = Number((performance.now() - guardrailStartedAt).toFixed(3));

  if (blocked) {
    const total_ms = Number((performance.now() - startedAt).toFixed(3));
    return {
      question,
      answer: fallbackAnswer[resolvedLanguage],
      sources: [],
      retrieval_ms: 0,
      llm_ms: 0,
      total_ms,
      latencyExceeded: false,
      guardrail: "pre_retrieval_safety",
      answerMode: "guardrail_refusal",
      telemetry: makeTelemetry({ languageRouting_ms, preRetrievalGuardrail_ms, lexicalRetrieval_ms: 0, groundedExtraction_ms: 0, total_ms, sourceCount: 0 }),
    };
  }

  const retrievalStartedAt = performance.now();
  const requiredTerms = requiredMatches(question, resolvedLanguage);
  const querySources = indexes[resolvedLanguage].search(question, 3);
  const directQuestionIsRelevant = isRelevant(querySources[0], requiredTerms);
  const documentSources = directQuestionIsRelevant
    ? []
    : suppliedDocumentIndexes[resolvedLanguage].search(question, 3);
  const sources = directQuestionIsRelevant ? querySources : documentSources;
  const lexicalRetrieval_ms = Number((performance.now() - retrievalStartedAt).toFixed(3));
  const retrieval_ms = lexicalRetrieval_ms;
  const latencyExceeded = retrieval_ms > RETRIEVAL_LIMIT_MS;
  const relevant = isRelevant(sources[0], requiredTerms);
  const renderedSources = sources.map(({ answer: _answer, query: _query, matchedTerms: _matchedTerms, documentText: _documentText, ...source }) => source);
  const extractionStartedAt = performance.now();
  const groundedDocumentAnswer = sources[0]?.documentText
    ? extractGroundedSentences(sources[0].documentText, question, resolvedLanguage)
    : null;
  const groundedExtraction_ms = Number((performance.now() - extractionStartedAt).toFixed(3));
  const total_ms = Number((performance.now() - startedAt).toFixed(3));
  const telemetry = makeTelemetry({ languageRouting_ms, preRetrievalGuardrail_ms, lexicalRetrieval_ms, groundedExtraction_ms, total_ms, sourceCount: renderedSources.length });

  if (latencyExceeded) return { question, answer: latencyAnswer[resolvedLanguage], sources: renderedSources, retrieval_ms, llm_ms: 0, total_ms, latencyExceeded: true, guardrail: "latency_exceeded", answerMode: "retrieval_guardrail", telemetry };
  if (!relevant) return { question, answer: fallbackAnswer[resolvedLanguage], sources: renderedSources, retrieval_ms, llm_ms: 0, total_ms, latencyExceeded: false, guardrail: "insufficient_context", answerMode: "insufficient_context", telemetry };
  if (groundedDocumentAnswer) return { question, answer: groundedDocumentAnswer, sources: renderedSources, retrieval_ms, llm_ms: 0, total_ms, latencyExceeded: false, guardrail: "source_backed_preview", answerMode: "document_extractive", telemetry };
  return { question, answer: sources[0]!.answer, sources: renderedSources, retrieval_ms, llm_ms: 0, total_ms, latencyExceeded: false, guardrail: "source_backed_preview", answerMode: "instant_source", telemetry };
}

export const OFFLINE_CORPUS_RECORD_COUNT = sources.length;
export const SUPPLIED_LONG_DOCUMENT_COUNT = suppliedDocumentSources.length;
