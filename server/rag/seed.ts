import type { InsertKnowledgeChunk } from "../../drizzle/schema";

/**
 * The seed text is adapted only from the task brief and the official MSMARCO-XI
 * dataset card. It is deliberately small so the retrieval benchmark remains
 * meaningful while administrators can add their own text through the UI.
 */
export const DEFAULT_KNOWLEDGE_SEED: InsertKnowledgeChunk[] = [
  {
    id: "seed-msmarco-english-overview",
    title: "MSMARCO-XI dataset overview",
    language: "English",
    sourceLabel: "Official MSMARCO-XI dataset card",
    sourceUrl: "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI",
    isActive: 1,
    content:
      "The MS MARCO Translations Dataset contains the MS MARCO question-answering dataset translated into several Indic languages. Every example retains original English content alongside translated content and translation metadata. It is intended for machine reading comprehension and question-answering research.",
  },
  {
    id: "seed-msmarco-hindi-overview",
    title: "MSMARCO-XI डेटासेट का परिचय",
    language: "Hindi",
    sourceLabel: "Official MSMARCO-XI dataset card",
    sourceUrl: "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI",
    isActive: 1,
    content:
      "MS MARCO Translations डेटासेट, MS MARCO प्रश्नोत्तर डेटासेट का कई भारतीय भाषाओं में अनुवादित रूप है। हर उदाहरण में मूल अंग्रेज़ी सामग्री, अनुवादित सामग्री और अनुवाद संबंधी मेटाडेटा रखा जाता है। इसका उपयोग मशीन रीडिंग कॉम्प्रिहेन्शन और प्रश्नोत्तर अनुसंधान के लिए किया जाता है।",
  },
  {
    id: "seed-msmarco-gujarati-overview",
    title: "MSMARCO-XI ડેટાસેટ પરિચય",
    language: "Gujarati",
    sourceLabel: "Official MSMARCO-XI dataset card",
    sourceUrl: "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI",
    isActive: 1,
    content:
      "MS MARCO Translations ડેટાસેટ એ MS MARCO પ્રશ્નોત્તર ડેટાસેટનું અનેક ભારતીય ભાષાઓમાં અનુવાદિત સ્વરૂપ છે. દરેક ઉદાહરણમાં મૂળ અંગ્રેજી સામગ્રી, અનુવાદિત સામગ્રી અને અનુવાદ સંબંધિત મેટાડેટા જાળવવામાં આવે છે. તેનો ઉપયોગ મશીન રીડિંગ કોમ્પ્રિહેન્શન અને પ્રશ્નોત્તર સંશોધન માટે થાય છે.",
  },
  {
    id: "seed-msmarco-fields",
    title: "MSMARCO-XI example structure",
    language: "English",
    sourceLabel: "Official MSMARCO-XI dataset card",
    sourceUrl: "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI",
    isActive: 1,
    content:
      "An MSMARCO-XI record includes a translated query, translated answer, query ID, query type, and passages. The passages object contains selection flags, original English passages, and translated passages. The record also contains the original English query and English answer, plus source-language, target-language, and translation-model metadata.",
  },
  {
    id: "seed-rag-pipeline",
    title: "Voice RAG pipeline contract",
    language: "English",
    sourceLabel: "HH Goa Task 2 brief",
    sourceUrl: null,
    isActive: 1,
    content:
      "The voice-enabled RAG pipeline accepts voice input, transcribes it to text, retrieves relevant context from indexed chunks, and generates an answer grounded in the retrieved context. This implementation keeps the TF-IDF vector index in Node.js memory so retrieval does not need an external vector-database round trip.",
  },
  {
    id: "seed-rag-latency",
    title: "Retrieval latency contract",
    language: "English",
    sourceLabel: "Application latency policy",
    sourceUrl: null,
    isActive: 1,
    content:
      "This application measures only the in-memory retrieval operation as retrieval_ms. The strict retrieval target is 180 milliseconds. If a retrieval takes more than 180 milliseconds, the server flags the result and does not generate a normal answer. Whisper transcription and remote language-model generation are measured separately because they are external service calls.",
  },
];
