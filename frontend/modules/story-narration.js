import { element, read, save } from "./common.js";
import { storyCues } from "../data/story-cues.js";

export function storyNarration(story, cues = storyCues[story.id], wholeLabel = "Nghe cả đoạn") {
  const audio = element("audio");
  audio.preload = "none";
  audio.src = "./assets/narration/" + story.id + ".m4a";
  const controls = element("div", undefined, "story-listen");
  const whole = element("button", "▶ " + wholeLabel, "button primary");
  const speed = element("select");
  const label = element("label", "Tốc độ ");
  for (const rate of [0.75, 1, 1.25]) speed.add(new Option(rate + "×", rate));
  const preferred = Number(read("story-listen-speed", 1));
  speed.value = [0.75, 1, 1.25].includes(preferred) ? preferred : 1;
  label.append(speed);
  const status = element("span", "", "practice-note");
  status.setAttribute("role", "status");
  controls.append(whole, label, status, audio);

  const lines = new Map();
  let selection, timer, generation = 0, locked = false, closed = false;
  function render() {
    const readingAll = selection?.all;
    whole.disabled = locked;
    whole.textContent = readingAll ? (selection.paused ? "▶ Nghe tiếp" : "Ⅱ Tạm dừng") : "▶ " + wholeLabel;
    for (const [index, { row, button, english }] of lines) {
      const current = selection && index >= selection.start && index < selection.end &&
        audio.currentTime >= cues[index] && audio.currentTime < cues[index + 1];
      row.classList.toggle("story-current", Boolean(current));
      button.disabled = locked;
      button.textContent = current && !readingAll ? "■ Dừng" : "▶ Nghe";
      button.setAttribute("aria-label", (current && !readingAll ? "Dừng đọc " : "Nghe ") + english);
    }
  }
  function stop() {
    generation++;
    clearTimeout(timer);
    audio.pause();
    selection = null;
    render();
  }
  function track() {
    clearTimeout(timer);
    if (!selection || selection.paused || audio.seeking || audio.paused) return;
    const remaining = cues[selection.end] - audio.currentTime;
    if (remaining <= 0.025) { stop(); return; }
    render();
    timer = setTimeout(track, Math.max(25, Math.min(150, remaining * 1000 / audio.playbackRate)));
  }
  function error() {
    stop();
    status.textContent = "Chưa phát được âm thanh. Kiểm tra kết nối rồi bấm nghe lại.";
  }
  function play(start, end, all) {
    if (locked || closed) return;
    const same = selection?.start === start && selection?.end === end && selection.all === all;
    if (same && !selection.paused) {
      if (!all) { stop(); return; }
      selection.paused = true;
      generation++;
      audio.pause();
      clearTimeout(timer);
      render();
      return;
    }
    const token = ++generation;
    if (audio.error) audio.load();
    if (!same) {
      audio.pause();
      audio.currentTime = cues[start];
    }
    selection = { start, end, all, paused: false };
    window.speechSynthesis?.cancel();
    for (const other of controls.closest("article")?.querySelectorAll("audio") ?? []) if (other !== audio) other.pause();
    status.textContent = "";
    audio.playbackRate = Number(speed.value);
    render();
    audio.play().then(() => { if (token === generation) track(); }).catch(() => { if (token === generation) error(); });
  }
  whole.onclick = () => play(0, story.lines.length, true);
  speed.onchange = () => {
    audio.defaultPlaybackRate = audio.playbackRate = Number(speed.value);
    save("story-listen-speed", Number(speed.value));
    track();
  };
  audio.defaultPlaybackRate = Number(speed.value);
  audio.onloadedmetadata = () => {
    if (selection && !audio.seeking && audio.currentTime < cues[selection.start]) audio.currentTime = cues[selection.start];
  };
  audio.onplaying = audio.onseeked = audio.ontimeupdate = track;
  audio.onended = stop;
  audio.onerror = () => { if (selection && !closed) error(); };
  function line([english, vietnamese], index) {
    const row = element("div", undefined, "story-utterance");
    const pair = element("details", undefined, "story-line");
    const summary = element("summary", english);
    summary.lang = "en";
    pair.append(summary, element("p", vietnamese));
    const button = element("button", "▶ Nghe", "story-replay");
    button.setAttribute("aria-label", "Nghe " + english);
    button.onclick = () => play(index, index + 1, false);
    lines.set(index, { row, button, english });
    row.append(pair, button);
    return row;
  }
  return { controls, line, stop, lock(value) { locked = value; stop(); },
    dispose() {
      closed = true;
      stop();
      audio.removeAttribute("src");
      audio.load();
    }
  };
}
