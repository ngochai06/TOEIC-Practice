import { element } from "./common.js";
import { measure } from "./voice-flow.js";
import { recordingWav } from "./voice-audio.js";

const cloudLimit = 30 * 16000;
const endings = { rising: "Lên giọng", falling: "Xuống giọng", level: "Tương đối ngang" };
const scoreLabels = { accuracy: "Phát âm", prosody: "Ngữ điệu và trọng âm", fluency: "Độ trôi chảy", completeness: "Đọc đủ từ" };
const wordIssues = {
  Mispronunciation: "Cần luyện lại", Omission: "Bỏ sót", Insertion: "Đọc thêm",
  UnexpectedBreak: "Ngắt ở vị trí này", MissingBreak: "Nên ngắt ở vị trí này", Monotone: "Thử thay đổi cao độ"
};
let service;
const clipCleanup = new WeakMap();

function audioCue(label, playback, start, end) {
  const cue = element("button", label, "button subtle");
  cue.type = "button";
  cue.onclick = async () => {
    clipCleanup.get(playback)?.();
    try { await playback.play(); } catch { return; }
    if (!Number.isFinite(playback.duration) || start >= playback.duration) return;
    playback.currentTime = start;
    if (!Number.isFinite(end)) return;
    const cleanup = () => {
      playback.removeEventListener("timeupdate", stopAtEnd);
      playback.removeEventListener("pause", cleanup);
      clipCleanup.delete(playback);
    };
    const stopAtEnd = () => {
      if (playback.currentTime >= Math.min(end, playback.duration)) {
        playback.pause();
        cleanup();
      }
    };
    clipCleanup.set(playback, cleanup);
    playback.addEventListener("timeupdate", stopAtEnd);
    playback.addEventListener("pause", cleanup, { once: true });
  };
  return cue;
}

function cloudAvailable() {
  service ??= fetch("./api/pronunciation").then(async response => response.ok && (await response.json()).configured === true).catch(() => false);
  return service;
}

function metrics(values) {
  const list = element("dl", undefined, "voice-metrics");
  for (const [label, value] of values) {
    const item = element("div");
    item.append(element("dt", label), element("dd", value));
    list.append(item);
  }
  return list;
}

function pitchChart(contour) {
  const chart = element("canvas", undefined, "voice-pitch");
  chart.width = 640;
  chart.height = 120;
  chart.setAttribute("role", "img");
  chart.setAttribute("aria-label", "Đường cao độ theo thời gian so với mức giữa của giọng bạn");
  const ctx = chart.getContext("2d");
  if (!ctx) return chart;
  const range = Math.max(5, ...contour.filter(Number.isFinite).map(Math.abs));
  const y = value => 60 - value * 49 / range;
  ctx.strokeStyle = "#809995";
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(8, y(0));
  ctx.lineTo(632, y(0));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#08786c";
  ctx.fillStyle = "#08786c";
  ctx.lineWidth = 2;
  let previous;
  contour.forEach((value, index) => {
    if (value === null) { previous = undefined; return; }
    const x = 8 + index * 624 / (contour.length - 1);
    if (previous) {
      ctx.beginPath();
      ctx.moveTo(...previous);
      ctx.lineTo(x, y(value));
      ctx.stroke();
    } else ctx.fillRect(x - 1, y(value) - 1, 2, 2);
    previous = [x, y(value)];
  });
  return chart;
}

function renderVoice(container, voice, playback) {
  if (!voice) {
    container.textContent = "Chưa nhận được đủ giọng nói rõ để đo cao độ. Hãy thử nói gần micro hơn.";
    return;
  }
  const range = new Intl.NumberFormat("vi", { maximumFractionDigits: 1 }).format(voice.range);
  container.replaceChildren(
    metrics([["Dao động cao độ", `${range} bán âm`], ["Cuối đoạn ghi", endings[voice.ending] ?? "Chưa đủ dữ liệu"], ["Khoảng ngắt từ 0,35 giây", String(voice.pauses.length)]]),
    pitchChart(voice.contour)
  );
  const seconds = n => n.toFixed(1).replace(".", ",") + " s";
  const proportion = Math.round(voice.pauseRatio * 100);
  {
    container.append(metrics([["Thời lượng nói¹", seconds(voice.duration)], ["Tỉ lệ ngắt", proportion + "%"], ["Ngắt dài nhất", seconds(voice.longest)]]));
    const guide = element("p", "", "voice-tip");
    guide.textContent = voice.longest >= 1.5 ? "Thử chia ý thành các cụm ngắn. Nghe lại khoảng ngắt dài nhất rồi nói lại cả cụm." :
      voice.duration >= 4 && voice.range < 2 ? "Cao độ ít thay đổi. Thử nhấn từ khóa bằng cách nâng nhẹ giọng rồi hạ ở cuối câu kể." :
      voice.duration > 12 && !voice.pauses.length ? "Thử ngắt nhẹ giữa hai ý để người nghe dễ theo dõi." :
      "Nghe lại và kiểm tra xem bạn đã ngắt đúng ranh giới giữa các ý chưa.";
    container.append(guide, element("small", "¹ Tính cả khoảng ngắt giữa lời nói, bỏ im lặng ở hai đầu. Ước lượng ngay trên máy, không chấm đúng sai."));
  }
  if (playback && voice.pauseSegments.length) {
    const details = element("details", undefined, "translation-hint");
    details.append(element("summary", "Nghe lại khoảng ngắt ước tính"));
    const list = element("ol");
    const format = new Intl.NumberFormat("vi", { maximumFractionDigits: 1 });
    for (const { start, end } of voice.pauseSegments) {
      const item = element("li");
      item.append(audioCue(`Nghe tại ${format.format(start)} giây`, playback, Math.max(0, start - 0.3), end + 0.3));
      list.append(item);
    }
    details.append(list);
    container.append(details);
  }
}

function renderAssessment(container, result, playback) {
  const scores = Object.entries(scoreLabels).flatMap(([key, label]) => result.scores[key] === null ? [] : [[label, `${result.scores[key]}/100`]]);
  if (Number.isFinite(result.wordsPerMinute)) scores.push(["Tốc độ theo từ Azure nhận dạng", `${result.wordsPerMinute} từ/phút`]);
  container.replaceChildren(metrics(scores));
  if (result.scores.prosody === null) container.append(element("p", "Bản ghi này chưa có điểm ngữ điệu.", "practice-note"));
  if (!result.words.length) return;
  const details = element("details", undefined, "translation-hint");
  details.open = true;
  details.append(element("summary", "Phản hồi từng từ"));
  const words = element("ul", undefined, "voice-word-list");
  for (const word of result.words) {
    const item = element("li");
    const title = element("strong", word.text);
    title.lang = "en";
    item.append(title);
    const issues = [word.error, ...word.prosody].filter(Boolean).map(issue => wordIssues[issue]);
    const score = word.accuracy !== null && word.error !== "Omission" ? `${word.accuracy}/100` : "";
    item.append(element("p", [score, ...issues].filter(Boolean).join(" · ") || "Chưa có điểm cho từ này", "practice-note"));
    if (word.error !== "Omission") {
      const sounds = word.phonemes.filter(sound => sound.accuracy !== null && sound.accuracy < 70);
      if (sounds.length) item.append(element("p", `Âm nên luyện: ${sounds.map(sound => `${sound.text} (${sound.accuracy})`).join(" · ")}`, "voice-sounds"));
      if (word.start !== null && playback) {
        const end = word.duration ? word.start + word.duration + 0.15 : undefined;
        const cue = audioCue("Nghe đoạn này", playback, Math.max(0, word.start - 0.1), end);
        cue.setAttribute("aria-label", `Nghe đoạn có từ ${word.text}`);
        item.append(cue);
      }
    }
    words.append(item);
  }
  details.append(words);
  container.append(details);
}

export function initPronunciation(root, playback) {
  const availability = element("p", "Chấm từng từ và âm cần cấu hình Azure Speech.", "practice-note");
  const option = element("label", undefined, "voice-consent");
  const consent = element("input");
  consent.type = "checkbox";
  option.append(consent, element("span", "Tự chấm phát âm qua Azure Speech (gửi bản ghi âm và câu mẫu)"));
  const local = element("section", undefined, "voice-feedback");
  const localOutput = element("div", undefined, "voice-contour");
  localOutput.setAttribute("role", "status");
  local.append(element("h4", "Cao độ và khoảng ngắt"), localOutput);
  const cloud = element("section", undefined, "voice-feedback");
  const state = element("p", undefined, "practice-note voice-status");
  state.setAttribute("role", "status");
  const cloudOutput = element("div", undefined, "voice-assessment");
  const retry = element("button", "Thử chấm lại", "button subtle");
  retry.type = "button";
  cloud.append(element("h4", "Chấm bài đọc · Tiếng Anh Mỹ"), state, retry, cloudOutput);
  root.append(availability, option, local, cloud);
  availability.hidden = option.hidden = local.hidden = cloud.hidden = true;
  const decodable = Boolean(globalThis.OfflineAudioContext);
  let enabled = false;
  let checkedService = false;
  let reference = "";
  let attempt;

  function updateCloudOption() {
    option.hidden = !reference || !enabled || !decodable;
    availability.hidden = !reference || !checkedService || enabled || !decodable;
    if (option.hidden) consent.checked = false;
  }
  function setReference(text) {
    reference = text;
    if (reference && decodable && !checkedService) cloudAvailable().then(value => {
      enabled = value;
      checkedService = true;
      updateCloudOption();
    });
    updateCloudOption();
  }

  function clearCloud() {
    attempt?.request?.abort();
    if (attempt) attempt.request = undefined;
    cloud.hidden = retry.hidden = true;
    state.textContent = "";
    cloudOutput.replaceChildren();
  }

  function reset() {
    clearCloud();
    attempt = undefined;
    local.hidden = true;
    localOutput.replaceChildren();
  }

  async function score(take) {
    if (attempt !== take || !take?.samples || !consent.checked || !enabled || !take.reference || take.request) return;
    cloud.hidden = false;
    retry.hidden = true;
    if (take.samples.length > cloudLimit) {
      state.textContent = "Azure chấm bản ghi tối đa 30 giây. Hãy thử đọc một đoạn ngắn hơn.";
      return;
    }
    const request = new AbortController();
    take.request = request;
    state.textContent = "Đang chấm bản ghi…";
    cloudOutput.replaceChildren();
    try {
      const response = await fetch("./api/pronunciation", {
        method: "POST",
        headers: { "Content-Type": "audio/wav", "X-Pronunciation-Reference": encodeURIComponent(take.reference) },
        body: recordingWav(take.samples),
        signal: request.signal
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Chưa chấm được bản ghi.");
      if (take.request !== request || attempt !== take) return;
      renderAssessment(cloudOutput, data, playback);
      state.textContent = "Đã có kết quả chấm để luyện tập.";
    } catch (error) {
      if (take.request !== request || attempt !== take) return;
      state.textContent = error.message || "Chưa chấm được bản ghi.";
      retry.hidden = false;
    } finally {
      if (take.request === request) take.request = undefined;
    }
  }

  consent.onchange = () => {
    if (consent.checked) score(attempt);
    else clearCloud();
  };
  retry.onclick = () => score(attempt);
  root.hidden = false;

  return {
    setReference,
    reset,
    async analyze(blob) {
      reset();
      const take = { reference };
      attempt = take;
      local.hidden = false;
      localOutput.textContent = "Đang đo cao độ và khoảng ngắt…";
      try {
        const { samples, voice } = await measure(blob);
        if (attempt !== take) return;
        take.samples = samples;
        renderVoice(localOutput, voice, playback);
        score(take);
      } catch {
        if (attempt === take) localOutput.textContent = "Trình duyệt chưa phân tích được định dạng bản ghi này. Bạn vẫn có thể nghe lại.";
      }
    }
  };
}
