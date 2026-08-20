import { describe, expect, it } from "vitest";
import { OFFLINE_MSMARCO_XI_CORPUS } from "./offlineCorpus";
import { previewQuestion } from "./service";

describe("offline MSMARCO-XI answer mode", () => {
  it("bundles six real source-backed records for each supported language", () => {
    expect(OFFLINE_MSMARCO_XI_CORPUS).toHaveLength(18);
    expect(OFFLINE_MSMARCO_XI_CORPUS.filter(chunk => chunk.language === "English")).toHaveLength(6);
    expect(OFFLINE_MSMARCO_XI_CORPUS.filter(chunk => chunk.language === "Hindi")).toHaveLength(6);
    expect(OFFLINE_MSMARCO_XI_CORPUS.filter(chunk => chunk.language === "Gujarati")).toHaveLength(6);
  });

  it("answers a matched question directly from the offline source corpus", () => {
    const result = previewQuestion({ question: "What is a corporation?", language: "English" });
    expect(result.answerMode).toBe("instant_source");
    expect(result.answer).toContain("company or group of people");
    expect(result.sources[0]?.id).toBe("msmarco-en-1102432");
  });

  it("keeps warm offline retrieval below the 200 ms contest target", () => {
    const started = performance.now();
    const result = previewQuestion({ question: "કોર્પોરેશન શું છે?", language: "Gujarati" });
    expect(result.answerMode).toBe("instant_source");
    expect(performance.now() - started).toBeLessThan(200);
  });
});
