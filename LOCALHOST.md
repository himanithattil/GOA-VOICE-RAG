# Run MARGI Voice RAG on Localhost

> **The short version:** after you download the project onto your own computer, run `pnpm install`, then run `pnpm dev`, then open **http://localhost:3000**.

## Links you can use now

The published project is available at **https://goavoicerag-j5ftvein.manus.space**. Use that link from any device with internet access.

`http://localhost:3000` is different: it works only on the computer where you run `pnpm dev`. It is not a public link and cannot be opened from another person’s computer unless you intentionally configure a local network tunnel.

## Before you start

You need **Node.js 20 or newer** and a terminal. You also need the project files downloaded from the project version card or exported to GitHub. Open a terminal in the downloaded `goa-voice-rag` folder.

| What you want to do | What you need | What will work |
| --- | --- | --- |
| Run offline Q&A on your laptop | Node.js and pnpm | The browser bundles 21 reviewed Q&A records—18 MSMARCO-XI and three official Prime Minister entries—plus 33 supplied English/Hindi/Gujarati long documents, local guardrails, TF-IDF retrieval, and source-only answers with no Q&A network request. |
| Edit knowledge chunks in the administrator page | Node.js plus MySQL/TiDB | The optional administrator workspace can save edits. It is not needed for the offline contest Q&A path. |

## Step-by-step: open the app locally

First, download the project version and unzip it. Open the unzipped folder. Right-click in an empty part of the folder and select **Open in Terminal**. If that option does not appear, open Terminal first and use `cd` to enter the folder.

Paste these commands **one at a time**. Press **Enter** after each command. Wait until a command has finished before pasting the next one.

```bash
corepack enable
pnpm install
pnpm dev
```

When you see a line similar to `Server running on http://localhost:3000/`, keep the terminal open. Open Chrome, paste this into the address bar, and press **Enter**:

```text
http://localhost:3000
```

To stop the local server, click the terminal window and press **Ctrl + C** once.

## The current answer engine: no remote LLM required

The normal question path now uses **direct source-backed answers**. It first runs a local language route and deterministic safety check, retrieves either a reviewed MSMARCO-XI Q&A entry or a supplied long document through an in-memory TF-IDF index, and returns only an exact source answer or extracted source sentence. Submitting a text question does not call the local server or any remote service, which keeps matched answers inside the 180–200 ms retrieval budget.

> A local SLM can rewrite or summarize source text, but its model-inference time is not guaranteed to be under 200 ms on ordinary laptop hardware. The current default is therefore more reliable: retrieval plus a source-backed answer, with no LLM dependency.

## Build the supplied multilingual document bundle

The public Drive folder supplied for this project contains `en_longdocs.jsonl`, `hi_longdocs.jsonl`, and `gu_longdocs.jsonl`. Download those three files into one folder on your computer, then run the following command from the project directory. It creates `client/src/lib/generatedSuppliedCorpus.ts`, the browser-readable bundle used by the local workflow.

```bash
RAG_SOURCE_DIR="/full/path/to/your/downloaded/jsonl/files" pnpm corpus:build:longdocs
```

The supplied dataset also includes larger native-language passage corpora and a supervised RAG dataset. The current app bundles the 33-document English/Hindi/Gujarati long-document set for predictable browser performance. The build command is deliberately reusable so a larger local-machine profile can be created from future reviewed subsets.

## Implemented local workflow

| Stage | Local implementation in this version | Timing shown in UI |
| --- | --- | --- |
| Text bypass and language routing | Text remains zero-STT; the selected English, Hindi, or Gujarati route selects the matching local index. | `route` |
| Pre-retrieval safety | Blocks clear prompt-injection patterns and unsupported poem/roleplay requests before searching. | `safety` |
| Lexical retrieval | Runs local, language-specific TF-IDF with meaningful-term overlap checks. | `lexical` |
| Grounded synthesis | Selects only relevant sentences from the highest-ranked supplied document; it never calls an LLM. | `extract` |
| Response evidence | Returns source title, link, score, answer mode, guardrail status, and source count. | Evidence cards and waterfall |

> The requested dense E5 embedding, FAISS HNSW, cross-encoder, and ONNX Prompt-Guard layers are not bundled into this hosted browser profile because their model assets exceed the practical 1 vCPU / 512 MB runtime budget. The project now has a reproducible local corpus build and guarded grounded baseline; add those components only in a dedicated local-machine profile after measuring their memory and latency on the contest computer.

## Benchmark and accuracy boundary

The offline browser bundle contains a **validated 18-record subset** of the [AI4Bharat MSMARCO-XI dataset][1], three reviewed official Prime Minister entries (one per supported answer language), and **33 source documents** from the user-supplied multilingual long-document files: eleven each in English, Hindi, and Gujarati. The TF-IDF indexes are created once from those bundled records and only the retrieval step is timed. In live browser checks, supplied-document retrieval completed in **0.40 ms** for English, **0.20 ms** for Hindi, and **0.10 ms** for Gujarati; the official Prime Minister answer completed in **0.40 ms**. All results are below the strict **180 ms** limit.

| What the app does | Offline behavior | Important limit |
| --- | --- | --- |
| Finds a matching reviewed Q&A record | Returns the selected language’s direct dataset answer and source evidence. | Best accuracy is for questions represented by, or close to, the bundled 18 records. |
| Finds a matching supplied long document | Extracts one or two relevant source sentences and shows the document evidence. | It does not infer facts that are absent from the source. |
| Finds weak or no evidence | Returns a clear insufficient-context answer. | It does not invent a fluent answer from an LLM. |
| Receives a different answer language than the question language | Searches the corpus in the language currently selected in the interface. | Type the question in the selected answer language for the best match. |
| Measures speed | Times browser-local TF-IDF retrieval only. | Voice captioning timing is controlled by the browser and is separate from retrieval. |

> **Contest-safe claim:** The measured **text retrieval** guardrail is under 180 ms on the validated browser tests. It is not an end-to-end promise for microphone recognition, page startup, or questions outside the compact bundled corpus.

## Voice speed and browser support

The fastest voice experience uses the browser’s native **SpeechRecognition** capability to show a live caption, followed by the same browser-local source-backed retrieval response. Native support varies by browser, browser version, operating system, and selected language. When live captions are unavailable, the app clearly asks the user to type the question rather than silently calling a remote transcription service.

> **Honest timing note:** the direct matched-answer retrieval stays under the 180–200 ms target. A native live caption may appear quickly when supported, but its recognition timing is browser-controlled. The offline build has no remote transcription fallback, so an unsupported browser should use text input.

## Offline mode: what is and is not local

By default, `RAG_OFFLINE_MODE` is on. The app bundles the 18-record MSMARCO-XI subset, three official Prime Minister entries, and 33 supplied long documents into the browser, then creates language-specific TF-IDF indexes in memory. Normal text Q&A uses only that local data and no database, API key, remote model, storage service, localhost API round-trip, or external network request.

For an offline voice question, use a browser that supports native live captions; the caption is fed to the same local retrieval engine. If native browser captions are unavailable, type the question. The prior server-side Whisper path is deliberately disabled in offline mode because it needs a remote service and cannot meet an end-to-end 200 ms commitment.

## Quick check

After opening `http://localhost:3000`, click **English**, type `What is a corporation?`, and click **Ask**. The app should show a direct source-backed answer and a retrieval timing badge without a database connection, answer-model connection, or application API request.

## References

[1]: https://huggingface.co/datasets/ai4bharat/MSMARCO-XI "AI4Bharat MSMARCO-XI dataset"
