# Trilingual Voice RAG: Simple Demo and Submission Guide

## What is already built

The app accepts either a typed question or a browser recording, supports **English, Hindi, and Gujarati**, retrieves source chunks using an in-memory TF-IDF and cosine-similarity index, and generates a grounded answer using the selected language. The knowledge base begins with six editable chunks based on the official MSMARCO-XI dataset card and the supplied task brief. [1]

> **Important:** The strict **180 ms** contract in this app applies to `retrieval_ms`: the Node.js in-memory retrieval operation. Whisper transcription and the remote language-model call are shown separately because they are external service calls. Do not claim the entire voice-to-LLM response is below 180 ms.

## Your five-minute demo script

| Time | What you click | What you say or type | What the reviewer should notice |
| --- | --- | --- | --- |
| 0:00 | Open the home page. | “This is my trilingual voice and text RAG application.” | The **180 ms** target and **Index warm** badge are visible. |
| 0:20 | Click **English**. | Type: `What does the MSMARCO-XI dataset contain?` Then click **Ask**. | The answer is grounded, source cards appear, and `retrieval_ms` is shown. |
| 1:00 | Click **Hindi**. | Type: `MS MARCO डेटासेट क्या है?` Then click **Ask**. | The answer is in Hindi; retrieval timing is again visible. |
| 1:40 | Click **Gujarati**. | Type: `MS MARCO ડેટાસેટ શું છે?` Then click **Ask**. | The answer is in Gujarati. |
| 2:20 | Point to the green telemetry card. | “The app computes session P50, P70, and P100 retrieval latency from the completed exchanges.” | P50, P70, and P100 values are displayed. |
| 2:45 | Click **Knowledge base**. | “Only an administrator can edit the source chunks that feed the in-memory index.” | A non-admin sees a sign-in/access message. An admin can add, edit, disable, or delete a chunk. |
| 3:20 | Return to the home page. Click **Record**, allow microphone permission, speak a short relevant question, then click **Stop**. | “Audio goes to Whisper, its transcript is automatically submitted to the same RAG path, and the history marks this entry as Voice.” | The recording becomes a transcript, then creates a Voice history entry with evidence and timing. |

## Click-by-click instructions for your own test

First, open the app preview. At the top-left of the page, leave **English** selected. Click inside the large white text box, paste the English question from the table above, and press the orange **Ask** button. Wait for the answer card. Read the `retrieval` badge aloud; this is the metric that must stay under 180 ms. Then repeat the same small routine with **Hindi** and **Gujarati**.

For a voice test, use Chrome or another browser with a working microphone. Click **Record**. When the browser asks to use your microphone, click **Allow**. Ask a short question that is related to the sample knowledge base, for example: “What does the MSMARCO-XI dataset contain?” Click **Stop** when finished speaking. Wait until **TRANSCRIBING** disappears. The transcript will enter the question box automatically, the app will submit it, and the session history will label that item **Voice**.

For the knowledge-base editor, click **Knowledge base** in the top-right. If you are not signed in as the project owner/admin, the page correctly refuses edits. When you are signed in as the owner, use the left form: type a title, paste a source paragraph, select one of the three languages, give the source a label, and click **Add and refresh index**. Return to the home page and ask a question containing words from your new chunk to show the refreshed retrieval result.

## Submission checklist

Record a short screen video using the script above. Keep the timing card and source snippets on screen whenever you demonstrate an answer. In your description, state that the index is **in-memory TF-IDF/cosine similarity in Node.js**, not an external vector database. Finally, create a source-control repository from the project files and submit that repository URL plus the video URL in the required form.

## References

[1] [AI4Bharat, “MSMARCO-XI Dataset Card”](https://huggingface.co/datasets/ai4bharat/MSMARCO-XI)
