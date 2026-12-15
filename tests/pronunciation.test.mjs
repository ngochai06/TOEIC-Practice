import { analyzeTranscript } from "../frontend/modules/voice-flow.js";
import test from "node:test";
import assert from "node:assert/strict";
import { handleApi } from "../backend/api.mjs";
import { analyzeVoice, recordingWav } from "../frontend/modules/voice-audio.js";

const rate = 16000;
const tone = (seconds, start, end = start) => Float32Array.from({ length: seconds * rate }, (_, index) => {
  const time = index / rate;
  return 0.2 * Math.sin(2 * Math.PI * (start * time + (end - start) * time ** 2 / (2 * seconds)));
});
const api = "https://practice.test/api/pronunciation";
const env = { AZURE_SPEECH_RESOURCE: "practice-speech", AZURE_SPEECH_KEY: "fixture-token" };
const request = (body = recordingWav(tone(0.5, 180)), headers = {}) => new Request(api, {
  method: "POST",
  headers: { "Content-Type": "audio/wav", "X-Pronunciation-Reference": encodeURIComponent("It’s ready."), ...headers },
  body
});

test("voice contour detects pitch direction, pauses and insufficient signal", () => {
  assert.equal(analyzeVoice(new Float32Array(rate)), null);
  assert.equal(analyzeVoice(tone(0.8, 160)).ending, "level");
  const voice = new Float32Array(Math.round(2.1 * rate));
  voice.set(tone(0.7, 160), Math.round(0.1 * rate));
  voice.set(tone(0.8, 120, 240), Math.round(1.25 * rate));
  const result = analyzeVoice(voice);
  assert.equal(result.ending, "rising");
  assert.equal(result.pauses.length, 1);
  assert.ok(result.pauses[0] > 0.36 && result.pauses[0] < 0.51);
  const [pause] = result.pauseSegments;
  assert.ok(Math.abs(pause.start - 0.8) < 0.06 && Math.abs(pause.end - 1.25) < 0.06);
  assert.ok(result.contour.some(point => point === null));
  assert.ok(result.range > 3);
  assert.equal(analyzeVoice(tone(0.8, 230, 130)).ending, "falling");
});

test("word speed requires timestamps supported by the actual recording", async () => {
  const words = "We can meet on Friday afternoon".split(" ").map((Word, index) => ({ Word, Offset: 1000000 + index * 6000000, Duration: 4500000 }));
  const score = async Words => (await handleApi(request(recordingWav(tone(4, 180))), env, async () => Response.json({
    RecognitionStatus: "Success", NBest: [{ AccuracyScore: 83, Words }]
  }))).json();
  const valid = await score(words);
  assert.equal(valid.wordsPerMinute, 104);
  assert.equal(valid.words[0].duration, 0.45);
  const truncated = await score(words.map((word, index) => index ? word : { ...word, Duration: 99000000 }));
  assert.equal(truncated.wordsPerMinute, undefined);
  assert.equal(truncated.words[0].duration, undefined);
});

test("pronunciation assessment sends valid scripted audio and returns separate scores and word feedback", async () => {
  const status = await handleApi(new Request(api), env);
  assert.deepEqual(await status.json(), { configured: true });
  const response = await handleApi(request(), { ...env, AZURE_SPEECH_PROSODY: "1" }, async (url, options) => {
    assert.equal(url, "https://practice-speech.cognitiveservices.azure.com/stt/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed");
    assert.equal(options.headers["Ocp-Apim-Subscription-Key"], env.AZURE_SPEECH_KEY);
    const params = JSON.parse(Buffer.from(options.headers["Pronunciation-Assessment"], "base64").toString("utf8"));
    assert.equal(params.ReferenceText, "It’s ready.");
    assert.equal(params.EnableProsodyAssessment, "True");
    assert.equal(params.EnableMiscue, "True");
    assert.equal(params.Granularity, "Phoneme");
    assert.equal(options.body.size, 44 + rate);
    return Response.json({
      RecognitionStatus: "Success",
      NBest: [{
        AccuracyScore: 78.4, ProsodyScore: 87.8, FluencyScore: 90, CompletenessScore: 50,
        Words: [
          { Word: "it's", AccuracyScore: 61, Offset: 1500000, ErrorType: "Mispronunciation",
            Feedback: { Prosody: { Break: { ErrorTypes: ["UnexpectedBreak"] } } },
            Phonemes: [{ Phoneme: "ɪ", AccuracyScore: 59 }] },
          { Word: "ready", ErrorType: "Omission" }
        ]
      }]
    });
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    scores: { accuracy: 78, prosody: 88, fluency: 90, completeness: 50 },
    words: [
      { text: "it's", accuracy: 61, error: "Mispronunciation", start: 0.15,
        prosody: ["UnexpectedBreak"], phonemes: [{ text: "ɪ", accuracy: 59 }] },
      { text: "ready", accuracy: null, error: "Omission", start: null, prosody: [], phonemes: [] }
    ]
  });
});

test("invalid pronunciation requests stay local and missing prosody does not become a zero score", async () => {
  const noSend = () => assert.fail("invalid requests must not reach Azure");
  const missing = await handleApi(request(), { AZURE_SPEECH_KEY: env.AZURE_SPEECH_KEY }, noSend);
  assert.equal(missing.status, 503);
  assert.equal((await handleApi(request(undefined, { Origin: "https://other.test" }), env, noSend)).status, 403);
  assert.equal((await handleApi(request(undefined, { "X-Pronunciation-Reference": "%bad-url" }), env, noSend)).status, 400);
  assert.equal((await handleApi(request(new Blob([new Uint8Array(64)])), env, noSend)).status, 415);
  assert.equal((await handleApi(request(recordingWav(new Float32Array(30 * rate + 1))), env, noSend)).status, 413);
  const silence = await handleApi(request(), env, () => Response.json({ RecognitionStatus: "NoMatch" }));
  assert.equal(silence.status, 422);
  const quota = await handleApi(request(), env, () => new Response(null, { status: 429 }));
  assert.equal(quota.status, 429);
  const short = await handleApi(request(), env, (_url, options) => {
    const params = JSON.parse(Buffer.from(options.headers["Pronunciation-Assessment"], "base64").toString("utf8"));
    assert.equal(params.EnableProsodyAssessment, "False");
    assert.equal(params.Granularity, "Phoneme");
    return Response.json({ RecognitionStatus: "Success", NBest: [{ AccuracyScore: 94 }] });
  });
  assert.deepEqual((await short.json()).scores, { accuracy: 94, prosody: null, fluency: null, completeness: null });
});

test("flow uses the spoken interval and supplied transcript rather than a model answer", () => {
  const audio = new Float32Array(8 * rate);
  audio.set(tone(2, 170), rate);
  audio.set(tone(2, 200), 4 * rate);
  const result = analyzeVoice(audio);
  assert.ok(Math.abs(result.duration - 5) < .1);
  assert.ok(Math.abs(result.pauseRatio - .2) < .03);
  assert.ok(Math.abs(result.longest - 1) < .1);
  assert.deepEqual(analyzeTranscript("Um, I think I think we'll leave. Well...", 4), {
    words: 8, wpm: 120, fillers: ["um", "well"], repeats: ["i think"]
  });
  assert.equal(analyzeTranscript("", 30).wpm, null);
  assert.equal(analyzeTranscript("yes", 1).wpm, null);
});
