export const SUPPORTED_LANGUAGES = ["English", "Hindi", "Gujarati"] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export type RagChunk = {
  id: string;
  title: string;
  content: string;
  language: SupportedLanguage;
  sourceLabel: string;
  sourceUrl: string | null;
};

export type RetrievedSource = {
  id: string;
  title: string;
  language: SupportedLanguage;
  sourceLabel: string;
  sourceUrl: string | null;
  snippet: string;
  score: number;
};

export const LANGUAGE_SETTINGS: Record<
  SupportedLanguage,
  { nativeLabel: string; whisperCode: "en" | "hi" | "gu"; systemInstruction: string }
> = {
  English: {
    nativeLabel: "English",
    whisperCode: "en",
    systemInstruction:
      "Write only in clear, concise English. Do not use another language unless it appears in a quoted source title.",
  },
  Hindi: {
    nativeLabel: "हिन्दी",
    whisperCode: "hi",
    systemInstruction:
      "केवल सरल, स्पष्ट हिन्दी में उत्तर दें। स्रोत में न होने वाली जानकारी न जोड़ें।",
  },
  Gujarati: {
    nativeLabel: "ગુજરાતી",
    whisperCode: "gu",
    systemInstruction:
      "માત્ર સરળ અને સ્પષ્ટ ગુજરાતીમાં જવાબ આપો. સ્રોતમાં ન હોય તેવી માહિતી ઉમેરશો નહીં.",
  },
};

export function isSupportedLanguage(value: string): value is SupportedLanguage {
  return SUPPORTED_LANGUAGES.includes(value as SupportedLanguage);
}
