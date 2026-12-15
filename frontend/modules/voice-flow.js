import { analyzeVoice, decodeRecording } from "./voice-audio.js";
import { element as el } from "./common.js";

// Share decoding with the pitch chart, including while the transcription is pending.
const recordings = new WeakMap();
export function measure(blob) {
  if (!recordings.has(blob)) recordings.set(blob, decodeRecording(blob).then(samples => ({
    samples, voice: analyzeVoice(samples)
  })));
  return recordings.get(blob);
}

export function analyzeTranscript(text, duration) {
  const tokens = text.toLowerCase().replaceAll("’", "'").match(/[a-z0-9]+(?:'[a-z]+)*/g) || [];
  const fillers = [], repeats = [];
  const filler = /^(?:u+h+|u+m+|er+m*|ah+|h+m+|well)$/;
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    if (filler.test(word)) fillers.push(word);
    for (let size = Math.min(4, i); size > 0; size--) {
      if (i + size > tokens.length) continue;
      const phrase = tokens.slice(i, i + size).join(" ");
      if (phrase !== tokens.slice(i - size, i).join(" ")) continue;
      repeats.push(phrase);
      for (const extra of tokens.slice(i + 1, i + size)) {
        if (filler.test(extra)) fillers.push(extra);
      }
      i += size - 1;
      break;
    }
  }
  return { words: tokens.length, fillers, repeats, wpm: duration >= 3 && tokens.length ? Math.round(tokens.length * 60 / duration) : null };
}

export function flowPanel(panel) {
  const summary = el("section", undefined, "voice-flow");
  panel.append(summary);
  let current, duration, last;
  function draw(text) {
    const { words, fillers, repeats, wpm } = analyzeTranscript(text, duration);
    summary.replaceChildren();
    if (!words) {
      summary.append(el("p", "Mở bản chép lời và gõ đúng những gì bạn đã nói để tính tốc độ, tìm từ đệm và cụm lặp ngay trên máy. Giữ cả những chỗ ngập ngừng."));
      return;
    }
    const grid = el("div", undefined, "flow-grid");
    for (const [label, value] of [["Số từ", words], ["Từ/phút", wpm ?? "—"], ["Từ đệm", fillers.length], ["Lặp liền nhau", repeats.length]]) {
      const item = el("div");
      item.append(el("strong", String(value)), el("span", label));
      grid.append(item);
    }
    summary.append(el("h4", "Nhịp nói · Ước tính từ bản chép lời"), grid);
    if (fillers.length) summary.append(el("p", "Có thể là từ đệm — " + [...new Set(fillers)].slice(0, 8).join(", ") + "."));
    if (repeats.length) summary.append(el("p", "Nghe lại đoạn lặp — " + [...new Set(repeats)].slice(0, 6).map(s => "“" + s + "”").join(", ") + "."));
    if (fillers.length || repeats.length) summary.append(el("p", "Kiểm tra xem bạn có chủ ý nhấn mạnh không. Nếu đang tìm ý, thử dừng ngắn ở cuối cụm thay vì lặp lại."));
    summary.append(el("small", wpm ? "Tốc độ tính từ lúc bắt đầu đến khi nói xong, gồm cả khoảng ngắt. Chỉnh bản chép lời nếu thiếu từ." :
      "Cần giọng nói rõ và ít nhất 3 giây từ lúc bắt đầu đến khi nói xong để ước tính tốc độ."));
  }
  return (audio, text) => {
    if (current === audio && last === text) return;
    last = text;
    if (audio !== current) {
      current = audio;
      duration = null;
      if (audio instanceof Blob && globalThis.OfflineAudioContext) measure(audio).then(({ voice }) => {
        if (current !== audio) return;
        duration = voice?.duration;
        draw(last);
      }).catch(() => {});
    }
    summary.hidden = !audio && !text;
    if (!summary.hidden) draw(text);
  };
}
