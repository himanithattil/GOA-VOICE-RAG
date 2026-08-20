import { describe, expect, it } from "vitest";
import { TfidfIndex, tokenize } from "./tfidf";

const chunks = [
  { id: "english", title: "Dataset languages", content: "The dataset supports English, Hindi, and Gujarati retrieval examples.", language: "English" as const, sourceLabel: "test", sourceUrl: null },
  { id: "hindi", title: "डेटासेट भाषा", content: "डेटासेट में हिन्दी प्रश्न और अनुवादित उत्तर शामिल हैं।", language: "Hindi" as const, sourceLabel: "test", sourceUrl: null },
  { id: "gujarati", title: "ડેટાસેટ ભાષા", content: "ડેટાસેટમાં ગુજરાતી પ્રશ્નો અને અનુવાદિત જવાબો સામેલ છે.", language: "Gujarati" as const, sourceLabel: "test", sourceUrl: null },
];

describe("in-memory TF-IDF retrieval", () => {
  it("tokenizes Unicode Indic-script text", () => {
    expect(tokenize("ગુજરાતી પ્રશ્નો અને हिन्दी उत्तर")).toContain("ગુજરાતી");
    expect(tokenize("ગુજરાતી પ્રશ્નો અને हिन्दी उत्तर")).toContain("हिन्दी");
  });

  it("returns the most relevant multilingual document", () => {
    const index = new TfidfIndex(chunks);
    expect(index.search("हिन्दी प्रश्न", 1)[0]?.id).toBe("hindi");
    expect(index.search("ગુજરાતી જવાબો", 1)[0]?.id).toBe("gujarati");
  });

  it("reports a retrieval time far below the 180 ms guardrail for a warm index", () => {
    const index = new TfidfIndex(chunks);
    const started = performance.now();
    index.search("English Hindi Gujarati", 3);
    expect(performance.now() - started).toBeLessThan(180);
  });
});
