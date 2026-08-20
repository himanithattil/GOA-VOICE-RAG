import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowUp,
  AudioLines,
  Check,
  CircleStop,
  Clock3,
  Database,
  FileText,
  Languages,
  Loader2,
  Mic,
  Volume2,
} from "lucide-react";
import { previewOfflineQuestion, type OfflineTelemetry } from "@/lib/offlineRag";

const languageOptions = [
  { value: "English" as const, label: "English", native: "EN" },
  { value: "Hindi" as const, label: "Hindi", native: "हिं" },
  { value: "Gujarati" as const, label: "Gujarati", native: "ગુ" },
];

type ChatEntry = {
  id: string;
  question: string;
  answer: string;
  language: "English" | "Hindi" | "Gujarati";
  sources: Array<{ id: string; title: string; language: string; sourceLabel: string; sourceUrl: string | null; snippet: string; score: number }>;
  retrieval_ms: number;
  llm_ms: number;
  total_ms: number;
  latencyExceeded: boolean;
  guardrail: string;
  answerMode: "instant_source" | "document_extractive" | "insufficient_context" | "retrieval_guardrail" | "guardrail_refusal";
  telemetry: OfflineTelemetry;
  inputMode: "Text" | "Voice";
};

function Metric({ label, value, warning = false }: { label: string; value: string; warning?: boolean }) {
  return (
    <div className={`rounded-xl border px-3 py-2 ${warning ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-200 bg-white text-slate-700"}`}>
      <p className="mono text-[10px] uppercase tracking-[0.14em] opacity-65">{label}</p>
      <p className="mono mt-0.5 text-sm font-medium">{value}</p>
    </div>
  );
}

export default function Home() {
  const [language, setLanguage] = useState<"English" | "Hindi" | "Gujarati">("English");
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<ChatEntry[]>([]);
  const [recording, setRecording] = useState(false);
  const [liveCaption, setLiveCaption] = useState("");
  const [voiceEngine, setVoiceEngine] = useState<"caption" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const recognitionRef = useRef<any>(null);
  const liveCaptionRef = useRef("");
  const captionFallbackRef = useRef(false);
  const captionStoppedByUserRef = useRef(false);

  const busy = isSubmitting;
  const latest = history[0];
  const averageRetrieval = useMemo(() => {
    if (!history.length) return "—";
    const value = history.reduce((sum, item) => sum + item.retrieval_ms, 0) / history.length;
    return `${value.toFixed(2)} ms`;
  }, [history]);
  const latencyPercentiles = useMemo(() => {
    const values = history.map(item => item.retrieval_ms).sort((left, right) => left - right);
    const percentile = (value: number) => {
      if (!values.length) return "—";
      const position = Math.max(0, Math.ceil(values.length * value) - 1);
      return `${values[Math.min(position, values.length - 1)]?.toFixed(2)} ms`;
    };
    return { p50: percentile(0.5), p70: percentile(0.7), p100: percentile(1) };
  }, [history]);

  const submitQuestion = (rawQuestion: string, inputMode: "Text" | "Voice") => {
    const cleanQuestion = rawQuestion.trim();
    if (cleanQuestion.length < 2) {
      toast.error("Please say or type a complete question first.");
      return;
    }
    setIsSubmitting(true);
    try {
      const result = previewOfflineQuestion({ question: cleanQuestion, language });
      setHistory(current => [
        {
          id: `${Date.now()}-${current.length}`,
          language,
          inputMode,
          ...result,
        },
        ...current,
      ]);
      setQuestion("");
      if (result.latencyExceeded) toast.warning("Retrieval crossed the strict 180 ms guardrail.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The question could not be answered.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const beginBrowserCaptioning = () => {
    const constructor = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    if (!constructor) return false;
    const recognition = new constructor();
    recognition.lang = language === "English" ? "en-US" : language === "Hindi" ? "hi-IN" : "gu-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) transcript += event.results[index][0]?.transcript ?? "";
      const nextCaption = transcript.trim();
      if (nextCaption) {
        liveCaptionRef.current = nextCaption;
        setLiveCaption(nextCaption);
        setQuestion(nextCaption);
      }
    };
    const handleUnavailableCaptions = () => {
      if (captionFallbackRef.current || captionStoppedByUserRef.current) return;
      captionFallbackRef.current = true;
      recognitionRef.current = null;
      setVoiceEngine(null);
      setRecording(false);
      toast.error("Offline voice mode needs native live captions in this browser. Please type your question instead.");
    };
    recognition.onerror = () => {
      handleUnavailableCaptions();
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      // A failed caption session may emit `end` after the recording fallback
      // has started. Do not overwrite the fallback’s active UI state.
      if (captionFallbackRef.current) return;
      setVoiceEngine(null);
      setRecording(false);
      const caption = liveCaptionRef.current.trim();
      if (caption.length >= 2) {
        void submitQuestion(caption, "Voice");
      } else if (captionStoppedByUserRef.current) {
        toast.error("I could not hear a complete question. Please try again or type your question.");
      } else {
        handleUnavailableCaptions();
      }
    };
    liveCaptionRef.current = "";
    captionFallbackRef.current = false;
    captionStoppedByUserRef.current = false;
    setLiveCaption("");
    recognition.start();
    recognitionRef.current = recognition;
    setVoiceEngine("caption");
    setRecording(true);
    return true;
  };

  const startRecording = () => {
    if (beginBrowserCaptioning()) return;
    toast.error("Offline voice mode needs native live captions in this browser. Please type your question instead.");
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      captionStoppedByUserRef.current = true;
      recognitionRef.current.stop();
      return;
    }
    setRecording(false);
  };

  return (
    <div className="min-h-screen bg-[#f5f7f4] selection:bg-orange-200">
      <header className="border-b border-slate-200 bg-[#f5f7f4]/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4 lg:px-10">
          <div />
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />INDEX WARM</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-5 py-6 lg:px-10 lg:py-10">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1.36fr)_minmax(360px,0.64fr)]">
          <section className="space-y-5">
            <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="mt-1 text-lg font-extrabold tracking-tight">Pick an answer language</h2>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><Languages className="h-4 w-4" /></div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                {languageOptions.map(option => {
                  const active = language === option.value;
                  return <button key={option.value} onClick={() => setLanguage(option.value)} className={`rounded-2xl border p-3 text-left transition-all ${active ? "border-slate-950 bg-slate-950 text-white shadow-lg shadow-slate-900/15" : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400"}`}>
                    <span className="flex items-center justify-between"><span className="text-sm font-bold">{option.label}</span>{active && <Check className="h-4 w-4 text-orange-300" />}</span>
                    <span className={`mono mt-1 block text-xs ${active ? "text-slate-300" : "text-slate-500"}`}>{option.native}</span>
                  </button>;
                })}
              </div>
            </div>

            <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="mt-1 text-lg font-extrabold tracking-tight">Voice or text, with a fast source answer</h2>
                </div>
                {voiceEngine === "caption" && <span className="flex items-center gap-2 text-xs font-semibold text-emerald-700"><AudioLines className="h-4 w-4 animate-pulse" />LIVE CAPTION</span>}
              </div>
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-3 focus-within:border-slate-400 focus-within:ring-4 focus-within:ring-slate-100">
                <textarea value={question} onChange={event => setQuestion(event.target.value)} onKeyDown={event => { if ((event.metaKey || event.ctrlKey) && event.key === "Enter") void submitQuestion(question, "Text"); }} placeholder={language === "English" ? "Ask something from the knowledge base..." : language === "Hindi" ? "ज्ञान-संग्रह से कोई प्रश्न पूछें..." : "જ્ઞાન-સંગ્રહમાંથી પ્રશ્ન પૂછો..."} className="min-h-28 w-full resize-none bg-transparent p-2 text-sm leading-6 outline-none placeholder:text-slate-400" disabled={busy} />
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-3">
                  <div className="flex gap-2">
                    <button onClick={recording ? stopRecording : startRecording} disabled={busy && !recording} className={`flex h-10 items-center gap-2 rounded-xl px-3 text-xs font-bold transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${recording ? "bg-red-600 text-white hover:bg-red-700" : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"}`}>
                      {recording ? <CircleStop className="h-4 w-4" /> : <Mic className="h-4 w-4" />}{recording ? "Stop" : "Record"}
                    </button>
                    <button onClick={() => void submitQuestion(question, "Text")} disabled={busy || question.trim().length < 2} className="flex h-10 items-center gap-2 rounded-xl bg-orange-400 px-4 text-xs font-extrabold text-slate-950 transition-all hover:bg-orange-300 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"><ArrowUp className="h-4 w-4" />Ask</button>
                  </div>
                </div>
              </div>
              {liveCaption ? <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs leading-5 text-emerald-950"><strong className="mono text-[10px] tracking-[0.12em]">LIVE CAPTION</strong><p className="mt-1">{liveCaption}</p></div> : null}
            </div>

            {latest ? <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4"><div className="flex items-center gap-2"><Volume2 className="h-4 w-4 text-orange-500" /><p className="mono text-[10px] font-medium tracking-[0.16em] text-slate-500">LATEST GROUNDED ANSWER</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 mono text-[10px] font-medium text-slate-600">{latest.language}</span></div>
              {latest.latencyExceeded && <div className="mt-4 flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span><strong>Latency guardrail triggered.</strong> Retrieval was slower than 180 ms, so normal generation was stopped.</span></div>}
              <p className="mt-5 whitespace-pre-wrap text-[15px] leading-7 text-slate-800">{latest.answer}</p>
              <div className="mt-5 grid gap-2 sm:grid-cols-3"><Metric label="retrieval" value={`${latest.retrieval_ms.toFixed(2)} ms`} warning={latest.latencyExceeded} /><Metric label="answer path" value={latest.answerMode === "instant_source" ? "source / instant" : latest.answerMode.replaceAll("_", " ")} /><Metric label="guardrail" value={latest.guardrail.replaceAll("_", " ")} /></div>
              <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-3"><p className="mono mb-2 text-[10px] font-medium tracking-[0.16em] text-slate-500">LOCAL WORKFLOW WATERFALL</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-5"><Metric label="route" value={`${latest.telemetry.languageRouting_ms.toFixed(2)} ms`} /><Metric label="safety" value={`${latest.telemetry.preRetrievalGuardrail_ms.toFixed(2)} ms`} /><Metric label="lexical" value={`${latest.telemetry.lexicalRetrieval_ms.toFixed(2)} ms`} /><Metric label="extract" value={`${latest.telemetry.groundedExtraction_ms.toFixed(2)} ms`} /><Metric label="sources" value={String(latest.telemetry.sourceCount)} /></div></div>
              <div className="mt-5"><p className="mono mb-2 text-[10px] font-medium tracking-[0.16em] text-slate-500">RETRIEVED EVIDENCE</p><div className="space-y-2">{latest.sources.map(source => <div key={source.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold text-slate-800">{source.title}</p><p className="mt-0.5 text-[11px] text-slate-500">{source.sourceLabel} · score {source.score.toFixed(3)}</p></div>{source.sourceUrl ? <a href={source.sourceUrl} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-orange-700 hover:underline">source</a> : null}</div><p className="mt-2 text-xs leading-5 text-slate-600">{source.snippet}</p></div>)}</div></div>
            </div> : <div className="rounded-[28px] border border-dashed border-slate-300 bg-white/60 p-8 text-center"><FileText className="mx-auto h-6 w-6 text-slate-400" /><p className="mt-3 text-sm font-bold text-slate-700">Your grounded answer will appear here</p><p className="mt-1 text-xs text-slate-500">The evidence cards make the retrieval transparent.</p></div>}
          </section>

          <aside className="space-y-5 xl:sticky xl:top-6 xl:self-start">
            <div className="rounded-[28px] bg-[#dceddf] p-6">
              <div className="flex items-center justify-end"><Database className="h-4 w-4 text-emerald-800" /></div>
              <div className="mt-6"><p className="text-3xl font-extrabold tracking-tight text-slate-950">{averageRetrieval}</p><p className="mt-1 text-xs text-emerald-950/70">Average retrieval across this session</p></div>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-emerald-950/10"><div className="h-full w-[22%] rounded-full bg-emerald-700" /></div>
              <p className="mt-2 mono text-[10px] text-emerald-950/60">LIMIT: 180.00 ms</p>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-emerald-900/10 pt-4"><Metric label="p50" value={latencyPercentiles.p50} /><Metric label="p70" value={latencyPercentiles.p70} /><Metric label="p100" value={latencyPercentiles.p100} /></div>
            </div>
            <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><p className="mono text-[10px] font-medium tracking-[0.16em] text-slate-500">SESSION HISTORY</p><h2 className="mt-1 text-lg font-extrabold tracking-tight">{history.length} exchanges</h2></div><Clock3 className="h-5 w-5 text-slate-400" /></div>
              <div className="mt-4 max-h-[530px] space-y-3 overflow-y-auto pr-1">{history.length ? history.map((item, index) => <article key={item.id} className="rounded-2xl border border-slate-200 p-3.5"><div className="flex items-center justify-between gap-2"><span className="mono text-[10px] text-slate-400">#{String(history.length - index).padStart(2, "0")} · {item.inputMode}</span><span className={`rounded-full px-2 py-1 mono text-[10px] ${item.latencyExceeded ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>{item.retrieval_ms.toFixed(2)} ms</span></div><p className="mt-2 line-clamp-2 text-xs font-bold leading-5 text-slate-800">{item.question}</p><p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-500">{item.answer}</p></article>) : <p className="rounded-2xl bg-slate-50 p-4 text-xs leading-5 text-slate-500">No questions yet. Your answers and evidence will be collected here for this session.</p>}</div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
