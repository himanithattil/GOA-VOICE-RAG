import { readFile } from "node:fs/promises";

const audio = await readFile("/home/ubuntu/Downloads/whisper-test.wav");
const audioData = `data:audio/wav;base64,${audio.toString("base64")}`;
const response = await fetch("http://localhost:3000/api/trpc/rag.transcribe?batch=1", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ 0: { json: { audioData, language: "English" } } }),
});

const payload = await response.json();
const data = payload?.[0]?.result?.data?.json;
if (!response.ok || !data?.text) {
  console.error(JSON.stringify(payload, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ text: data.text, detectedLanguage: data.detectedLanguage }, null, 2));
