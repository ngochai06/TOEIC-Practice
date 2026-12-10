const english = { expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] };
export async function provider() {
  try {
    const response = await fetch("./api/status", { signal: AbortSignal.timeout(10000) });
    if (response.ok && (await response.json()).configured) return "server";
  } catch { /* Check the device model when the server is unavailable. */ }
  try {
    if (await globalThis.LanguageModel?.availability(english) === "available") return "device";
  } catch { /* LanguageModel can be unavailable in a restricted browser. */ }
  return "none";
}
export async function ask(engine, action, payload, { signal } = {}) {
  if (engine === "device") {
    const instruction = {
      hint: "Give a short outline and two useful phrases for this TOEIC task. Include General American IPA and a Vietnamese gloss for each phrase.",
      review: "For each request say whether the answer covers it fully, partly or misses it. Accept alternative opinions. Quote the learner's exact words, explain up to three priority fixes, then give an improved English answer preserving their intent and facts. Label proposed additions. For a read-aloud transcript compare words with the reference. Assess content and wording only; do not infer pronunciation or issue an official score.",
      chat: "Continue this TOEIC tutoring conversation with a concise answer and one follow-up question. If you recommend English vocabulary, include General American IPA and a Vietnamese gloss for each item."
    }[action];
    const format = action === "review" && payload.withPractice ? ' Return JSON with feedback (your readable review as one string) and practice (null if no clear wording error, otherwise one object containing title, quote copied exactly from the learner, correction replacing that quote, reason, prompt (new workplace sentence with one ____ gap), and answer (missing English words)).' : "";
    const session = await LanguageModel.create({ ...english, initialPrompts: [{ role: "system", content: "You are an English-language TOEIC tutor. " + instruction + format }] });
    try { return await session.prompt(JSON.stringify(payload)); }
    finally { session.destroy(); }
  }
  const audio = action === "transcribe";
  const response = await fetch("./api/" + action, {
    method: "POST", headers: { "Content-Type": audio ? payload.type : "application/json" },
    body: audio ? payload : JSON.stringify(payload), signal
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Yêu cầu AI chưa thành công.");
  return action === "roleplay" ? data.roleplay : data.text;
}
