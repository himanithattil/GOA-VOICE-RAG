# Local Multilingual RAG Implementation Scope

## Supplied source inventory

The public Drive folder supplied by the user contains native-language corpus files and long-document files for **15 Indic languages**, plus a `rag_sft_dataset.jsonl` file. The files immediately relevant to the existing MARGI interface are `en_corpus.jsonl` (21.1 MB), `hi_corpus.jsonl` (46.1 MB), and `gu_corpus.jsonl` (44.7 MB), along with their much smaller `*_longdocs.jsonl` companions. The shared folder is available at [the user-provided Drive folder](https://drive.google.com/drive/folders/1jcm7ALsYc9yrOgEinvzxXsTHftZ7W19c?usp=sharing).

The folder is publicly readable without a Google Workspace connector. It exposes download actions for each JSONL asset, so the ingestion work can remain reproducible from a local machine without relying on a logged-in cloud account.

The public metadata identifies the English schema sample as Drive file `1E8UXu1YOTKJqjYgG50_F-HXYOtc4G95c` (`en_longdocs.jsonl`). Its reproducible download target is `https://drive.google.com/uc?export=download&id=1E8UXu1YOTKJqjYgG50_F-HXYOtc4G95c`.

The matching Hindi and Gujarati long-document samples are Drive files `1kBm88id_rEc-hOGqBqcKpV8qhq1jHy47` and `1jATwJOHZ9l6G_5Gw_pLB4w-rQqf4a-i7`. Their inspected JSONL records share the fields `doc_id`, `title`, `text`, `paragraphs`, `source_lang`, and `topic`, which is suitable for one common local document-chunk adapter.

The full corpus identifiers are `1gC3_nliSJYS9xsLJ1e3M-LWtU-llXc-0` (English), `14uGTMwJRaDBIBhjh6GUWuPIDxjuJrIbN` (Hindi), and `1naWQaPu95XDYfzAdGfhSvHCMP59Zwnct` (Gujarati). The next implementation step will inspect a bounded sample of each before deciding the production index profile.

The inspected English corpus records use `passage_id`, `text`, `source_lang`, `source_query_ids`, and `is_selected`; this is appropriate for passage-native retrieval. The supervised RAG file is Drive file `1B_NKxxmMA6ApP-zdEiwD5e-4Zgyuxo10` and uses a chat-style `messages` array with `system`, `user`, and `assistant` roles. Its user message combines a source `Context`, question, and explicit response-language instruction, while its assistant message is the source-grounded target answer. This gives the project a local evaluation format for grounded synthesis without invoking a remote LLM.

## Local-first architecture decision

The requested architecture will be implemented in stages. Text input remains the deterministic zero-STT path. The offline core will ingest reviewed corpus records, apply language routing and safe refusal checks, retrieve from local indexes, validate relevance, extract only source-supported sentences, and return per-stage telemetry. The server will not call Sarvam, a remote LLM, or external retrieval APIs in the standard Q&A path.

The currently hosted WebDev runtime has a 1 vCPU / 512 MB ceiling, so the full 15-language dense model, FAISS HNSW indexes, cross-encoder, and ONNX prompt guard are best treated as a **local-machine build profile** rather than bundled into the current hosted web client. The first implementation target is a robust local ingestion/indexing foundation with deterministic guardrails and browser-visible telemetry, then optional local dense-model assets can be enabled on hardware that has enough memory.

## Initial corpus priorities

| Priority | Scope | Reason |
| --- | --- | --- |
| 1 | English, Hindi, Gujarati corpus schema and quality sample | These are the three currently supported output languages. |
| 2 | Deterministic language routing and safety/refusal controls | Prevents the unrelated-answer problem reported by the user. |
| 3 | Local index build and evaluation corpus | Establishes measurable accuracy and latency before larger-model add-ons. |
| 4 | Optional E5/FAISS/reranker profile | Adds semantic recall only after the lightweight grounded path is correct and benchmarked. |

## Initial live verification

The updated development interface loaded with the local workflow notice visible and accepted the English control question, “How do neural networks process sequence data?” The next submission checks that the response is extracted from a user-supplied source document and that its local stage timings are rendered in the interface.

The English control answer was extracted strictly from the supplied neural-network document and returned in **0.40 ms** of retrieval time. The visible waterfall reported local routing, safety, lexical retrieval, extraction, and source-count stages. The language selector then switched to Hindi with its Hindi input prompt, ready for the native-script control test.

The Hindi renewable-energy control returned an extractive Hindi answer based on the supplied Hindi document, including solar energy, wind energy, and hydroelectric projects. Its measured retrieval time was **0.20 ms**, with the source card, local waterfall, and native-script answer all visible.

The interface then switched to Gujarati and accepted a Gujarati question using the supplied renewable-energy document’s native topic terms. The next submission validates Gujarati extraction and completes the three-language live check.

The Gujarati control returned a Gujarati extractive answer about solar energy, wind energy, environmental protection, and battery storage. Its measured retrieval time was **0.10 ms** with three visible local source results. The initial browser verification is therefore complete across English, Hindi, and Gujarati.

The final local workflow build was refreshed with the official three-language Prime Minister entries, and the exact English Prime Minister question was entered for the final precision check.

The final browser check returned the correct official-source answer—Narendra Modi is the Prime Minister of India—in **0.40 ms**. The answer displayed the official PM India evidence card, a 0.961 retrieval score, and local waterfall timings; it no longer returns an unrelated passage for this question.
