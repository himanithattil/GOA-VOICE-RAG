import type { RagChunk, SupportedLanguage } from "./types";

type OfflineRow = readonly [id: string, language: SupportedLanguage, question: string, answer: string];

const rows: OfflineRow[] = [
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

const labels: Record<SupportedLanguage, { question: string; answer: string; passage: string }> = {
  English: { question: "Question", answer: "Answer", passage: "Selected supporting passage" },
  Hindi: { question: "प्रश्न", answer: "उत्तर", passage: "चयनित सहायक अंश" },
  Gujarati: { question: "પ્રશ્ન", answer: "જવાબ", passage: "પસંદ કરેલો આધાર અંશ" },
};

export const OFFLINE_MSMARCO_XI_CORPUS: RagChunk[] = rows.map(([id, language, question, answer]) => {
  const label = labels[language];
  return {
    id,
    title: `MSMARCO-XI ${language} Q&A #${id.split("-").at(-1)}`,
    language,
    sourceLabel: "AI4Bharat MSMARCO-XI offline subset (18 records)",
    sourceUrl: "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI",
    content: `${label.question}: ${question}\n\n${label.answer}: ${answer}\n\n${label.passage}: ${answer}\n\nMSMARCO-XI offline metadata — bundled corpus; source: eng_Latn; target language: ${language}.`,
  };
});
