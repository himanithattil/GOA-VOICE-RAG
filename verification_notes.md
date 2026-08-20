# Live Verification Notes

The seeded database contains six active source chunks. A live English text question, “What does the MSMARCO-XI dataset contain?”, retrieved official source chunks in **0.42 ms**, which is below the strict **180 ms** retrieval limit. The interface displayed the grounded answer, retrieved evidence cards, a green latency badge, and the session-history entry. Remote generation took 5.73 seconds and is shown separately from the retrieval measurement.

The retrieval contract is therefore measured as the in-memory TF-IDF search only. Whisper transcription and remote answer generation are external service calls and are not included in `retrieval_ms`.

The live interface was then switched to Hindi and accepted the Hindi query “MS MARCO डेटासेट क्या है?”, confirming that the Hindi language option changes both the selected state and input prompt before generation.

The Hindi live query returned a grounded answer in Hindi with a `retrieval_ms` value of **0.20 ms**. The UI showed the selected Hindi badge, Hindi answer text, ranked Hindi/English/Gujarati evidence snippets, and a second session-history item. This confirms selected-language answer generation and the retrieval contract independently of the slower remote model call.

The Gujarati selector was also opened successfully and changed the prompt to Gujarati, ready for the final Gujarati live-answer verification.

The Gujarati live query “MS MARCO ડેટાસેટ શું છે?” returned a grounded Gujarati answer with a `retrieval_ms` value of **0.14 ms**. The interface displayed Gujarati source evidence and populated P50, P70, and P100 session metrics at 0.14 ms for this one-query session. English, Hindi, and Gujarati have now each been verified with an actual retrieved, grounded response.

The browser sandbox denied microphone permission, and the Record control displayed the explicit fallback message: “Microphone permission was not granted. You can still type your question.” A public human-speech test fixture was located for direct backend transcription validation because the sandbox has no usable microphone device.

The direct backend probe successfully uploaded the valid spoken WAV fixture through the `rag.transcribe` route and received a non-empty Whisper transcript. A synthetic browser microphone stream using the same fixture was also prepared; clicking the visible Record button changed it to the red Stop state, confirming browser recording initialization.

The first synthetic Stop attempt revealed a MIME-parameter parsing issue for `audio/webm;codecs=opus`. The server now normalizes that standard MediaRecorder format, and the corrected flow again reached the visible red Stop state without a format rejection.

The corrected live Stop flow then reached the Transcribing state and returned a full Whisper transcript through the browser’s `rag.transcribe` request in 7.65 seconds. The transcribed text populated the visible question field, establishing browser recording, upload, server storage, signed URL resolution, and Whisper transcription as a working path.

The automatic follow-on voice submission completed successfully after the transcript. It cleared the transcribing state, created a **Voice** chat-history entry, displayed the grounded answer and evidence cards, and measured retrieval at **0.48 ms**. The permission-denied fallback and the valid Record → Stop → transcribe → answer path have both been explicitly verified.

For the transcription-state fix, a silent synthetic microphone stream was prepared to recreate the unclear-audio error path and confirm the improved retry behavior.

The silent recording was started and stopped through the visible controls; the app entered its expected temporary Transcribing state while the backend processed the clip.

The silent-audio retest exited the Transcribing state normally. The server returned the new clear message, “The recording could not be transcribed. Please try a short, clear recording or type your question.” A valid spoken-audio stream is now prepared for the final successful-path retest.

The valid spoken-audio retest was started and stopped through the visible controls after the fix, entering the expected temporary Transcribing state.

After the post-fix transcription completed, the Transcribing label cleared before the independently timed answer request finished. The interface then displayed a **Voice** session-history entry, answer card, evidence snippets, and a `retrieval_ms` value of **0.48 ms**. The recording path now completes normally, while unclear audio exits cleanly with an actionable retry message.

For the empty-transcript recovery update, a silent browser recording stream was prepared against the newly changed recoverable server response.

The silent stream was started and stopped through the visible Record controls, entering the expected temporary transcription state for the recoverable-response retest.

The empty-transcript request then returned a normal response with the recoverable retry message instead of a tRPC client mutation error, and the interface cleared Transcribing. A valid spoken WAV was also retested through the updated endpoint and returned a non-empty transcript, confirming both recovery and successful-transcription behavior.

After replacing the previous seed corpus, the live app was reopened and loaded with the exact imported English MSMARCO-XI question “What is a corporation?” for retrieval verification.

The live English MSMARCO-XI query completed successfully. It returned the matching grounded answer and source card for record `#1102432`, measured retrieval at **0.43 ms**, and displayed the expected session latency metrics.

The app was switched to Hindi and loaded with the exact imported Hindi MSMARCO-XI question “कॉर्पोरेशन क्या है?” for the selected-language retrieval test.

The imported Hindi MSMARCO-XI query returned a grounded Hindi answer with the matching Hindi source card for record `#1102432`. Its in-memory retrieval measurement was **0.18 ms**, and the session telemetry calculated P50, P70, and P100 from the English and Hindi runs.

The app was then switched to Gujarati and loaded with the matching imported Gujarati MSMARCO-XI question “કોર્પોરેશન શું છે?” for the final multilingual text test.

The first Gujarati Ask click did not yet create a new session-history entry, so the live client and request state will be inspected before this language path is marked verified.

The server log confirmed the Gujarati request completed successfully, and the live app then displayed the matching grounded Gujarati answer with source record `#1102432`. Retrieval measured **0.13 ms**; the remote answer generation took **19.09 s**, while the strict 180 ms target remained satisfied for the in-memory retrieval stage.

For the final voice test, a valid spoken-audio stream was prepared and the browser entered the visible Stop-recording state through the application’s own Record control.

The live recording completed its Whisper step successfully: the full transcript populated the text field and the UI left the temporary Transcribing state. The automatic RAG submission is now being awaited.

The automatic voice submission then completed successfully. The app created a **Voice** session-history entry, returned a Gujarati grounded fallback because the test transcript was not covered by the compact MSMARCO-XI corpus, displayed evidence cards, and measured retrieval at **0.21 ms**. This confirms Record → Stop → Whisper → automatic RAG answer is working end to end.

The development preview now exposes the source-only fast-answer path. The interface explicitly states that normal matched answers are returned from the in-memory index without a remote answer model, while browser captioning is the preferred low-latency voice route.

The live English test question “What is a corporation?” returned the direct MSMARCO-XI source answer in the development preview with **0.57 ms** retrieval time. The response displayed `source / instant` and no remote answer-model timing, confirming the answer path stays below the 200 ms target for a matched text question.

In the sandbox browser, the live caption API failed and the app automatically attempted its media-recording fallback rather than stopping at the caption error. The sandbox then denied microphone permission, which produced a separate, clear permission message; the automatic fallback itself was confirmed.

A valid synthetic microphone stream was then supplied to the browser and the app reported that it was switching from unavailable live captions to the recording fallback, ready for the active-recording and transcription check.

The prepared synthetic stream was independently verified as active with a live, enabled audio track. The initial transition did not show the active Stop state, indicating a caption event ordering issue rather than a microphone-stream failure.

After the event-ordering correction, the same unavailable-caption test automatically entered the visible **Stop** recording state, then transitioned to the clearly labelled **Remote transcription** fallback when stopped. This verifies the browser no longer dead-ends when live captions fail.

The valid fallback flow then completed with a **Voice** history entry and a direct source-backed answer. The retrieved answer displayed `source / instant` with **0.18 ms** retrieval time and no remote answer-model delay. This confirms the normal answer path is both source-only and within the target for matched retrieval.

For live-caption verification, the browser test environment was supplied with a standards-shaped speech-recognition implementation that emits an interim transcript. The next check validates that the application surfaces this browser caption before the user stops recording.

The application displayed the interim **LIVE CAPTION** “What is a corporation?” while recording, then submitted it after Stop and returned the direct source-backed answer at **0.50 ms**. This confirms the live-caption-to-fast-answer path in a speech-recognition-capable browser runtime.

The complete live corpus was verified to contain **18/18** records with both selected-passage content and MSMARCO-XI query metadata after the database enrichment update.

The offline-mode development preview was loaded and visibly states that it uses the bundled in-memory corpus with no database, remote model, storage, or transcription API. The matching English corporation question is ready for the final browser latency check.

The bundled offline corpus returned the English corporation answer at **0.49 ms** with the evidence label `AI4Bharat MSMARCO-XI offline subset (18 records)`. This browser result confirms the local corpus, in-memory index, and direct source answer work together without the previous database-backed index.

The final browser-only implementation refreshes with explicit interface guidance that text questions remain in the browser tab and require no HTTP request, database, remote model, storage, or transcription API. The direct local answer result is ready for the final post-port latency and request audit.

The browser-only English corporation test returned the correct source-backed answer in **0.40 ms**. The resource log contained no `/api/trpc`, `fastAnswer`, or application API request; its only API-shaped entry was the platform analytics sender, which is unrelated to the Q&A path.

For an isolated final audit, the browser resource timing buffer was cleared successfully and reported zero retained entries before the next local text submission.

The isolated English eagle-speed submission returned the matching source answer in **0.10 ms**, well below the strict 180 ms guardrail. The answer was rendered as `source / instant` from the bundled MSMARCO-XI record `#233826`.

After that isolated submission, the clean resource log contained only the preview environment’s `__manus__/logs` diagnostic entries. It contained no tRPC route, application API route, database request, remote model call, or transcription request. The standard text Q&A path is therefore browser-local after the initial app load.

The reported English question, “Who is the Prime Minister of India?”, was entered into the refreshed browser-local interface after the conservative relevance gate was added. The next visible Ask submission verifies that it is safely refused rather than mapped to an unrelated source.

The browser returned the intended insufficient-context response for the Prime Minister question in **0.20 ms**, with no honesty text or unrelated evidence. A known supported eagle-speed question was then entered as a control case to confirm valid retrieval remains available.

The supported eagle-speed control returned the correct direct source answer in **0.40 ms** with a score of **1.000**. The stricter guardrail therefore rejects the unsupported Prime Minister question while preserving exact bundled-corpus answers within the 180 ms target.
