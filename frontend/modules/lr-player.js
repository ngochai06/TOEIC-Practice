import { element, read, save } from "./common.js";
import { icon } from "./navigation.js";
import { canSpeak } from "./speech.js";
import { scriptLines } from "./lr-practice.js";

export function listeningPlayer(container, group, block, onHint) {
  const testing = block.exam && !block.checked;
  const strict = Boolean(block.sequence);
  const lines = scriptLines(group, block);
  if (strict && group.part >= 3) {
    for (const q of group.questions) lines.push({ text: q.prompt, voice: 0, number: q.n });
  }
  const player = element("div", undefined, "lr-player");
  const controls = element("div", undefined, "lr-controls");
  const play = element("button", undefined, "button primary");
  play.id = "lr-play";
  const speed = element("select");
  speed.setAttribute("aria-label", "Tốc độ nghe");
  for (const rate of [0.75, 0.9, 1, 1.15]) speed.append(new Option(rate + "×", rate));
  speed.value = String(read("lr-speed", 1));
  if (!speed.value) speed.value = "1";
  const bars = element("div", undefined, "lr-bars");
  bars.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 35; i++) {
    const bar = element("i");
    bar.style.height = (12 + 34 * Math.abs(Math.sin(i * .61) * Math.cos(i * .19))) + "px";
    bars.append(bar);
  }
  const note = element("small");
  note.setAttribute("role", "status");
  const transcript = element("details", undefined, "lr-script");
  transcript.append(element("summary", block.checked ? "Xem lời thoại" : "Xem lời thoại · Tính là gợi ý"));
  for (const line of lines) {
    const p = element("p");
    p.lang = "en";
    if (line.label) p.append(element("b", line.label + ". "));
    p.append(line.text);
    transcript.append(p);
  }
  transcript.open = block.aided || block.checked;
  transcript.ontoggle = () => {
    if (transcript.open && !block.checked && !block.aided) {
      block.aided = true;
      transcript.firstChild.textContent = "Lời thoại · Đã dùng gợi ý";
      onHint();
    }
  };
  controls.append(play);
  if (testing) speed.value = "1";
  else controls.append(speed);
  player.append(bars, controls, note);
  if (!testing) player.append(transcript);
  container.append(player);

  let generation = 0, timer, current, started = false;
  function stop(message = "") {
    generation++;
    clearTimeout(timer);
    if (current) {
      current.onend = current.onerror = current.onstart = null;
      current = null;
      window.speechSynthesis?.cancel();
    }
    bars.classList.remove("playing");
    play.replaceChildren(icon("speaker"), started ? "Nghe lại" : "Nghe bài");
    note.textContent = message;
  }
  function start() {
    if (!canSpeak()) return;
    stop();
    started = true;
    if (strict) play.disabled = true;
    const turn = generation;
    play.replaceChildren(strict ? "Đang nghe · 1 lượt" : "Dừng nghe");
    const fail = () => {
      if (turn !== generation) return;
      play.disabled = false;
      block.sequence?.error();
      stop(testing ? "Không phát được. Hãy kiểm tra giọng tiếng Anh và bấm Nghe lại." : "Không phát được giọng đọc. Bấm Nghe lại hoặc mở lời thoại để tiếp tục.");
    };
    function say(i) {
      if (turn !== generation) return;
      if (i === lines.length) {
        stop("Đã nghe hết bài.");
        if (strict) {
          play.hidden = true;
          block.sequence.ended();
        }
        return;
      }
      const line = lines[i];
      const voices = speechSynthesis.getVoices().filter(v => /^en\b/i.test(v.lang));
      const voice = voices[line.voice] || voices[0];
      const utterance = current = new SpeechSynthesisUtterance((line.choice ? line.label + ". " : "") + line.text);
      utterance.lang = voice?.lang || "en-US";
      if (voice) utterance.voice = voice;
      utterance.rate = Number(speed.value);
      if (group.part === 3 && line.voice && !voices[line.voice]) utterance.pitch = line.voice === 1 ? 1.2 : .8;
      utterance.onstart = () => {
        if (turn !== generation) return;
        bars.classList.add("playing");
        note.textContent = line.number ? "Câu " + line.number : line.choice ? "Phương án " + line.label : group.part === 3 ?
          "Người nói " + line.label + " · " + (i + 1) + "/" + lines.length : "Đang phát";
      };
      utterance.onend = () => {
        if (turn !== generation) return;
        current = null;
        if (strict) block.sequence.save(i + 1);
        timer = setTimeout(() => say(i + 1), line.number && i < lines.length - 1 ? 6500 : line.choice ? 480 : 250);
      };
      utterance.onerror = fail;
      try { speechSynthesis.speak(utterance); } catch { fail(); }
    }
    say(block.sequence?.cursor() ?? 0);
  }
  const toggle = () => {
    if (play.disabled) return false;
    if (current || play.textContent === "Dừng nghe") stop("Đã dừng.");
    else start();
    return true;
  };
  play.onclick = toggle;
  speed.onchange = () => {
    save("lr-speed", Number(speed.value));
    start();
  };
  stop();
  if (!canSpeak()) {
    play.disabled = speed.disabled = true;
    block.sequence?.error();
    note.textContent = testing ? "Cần trình duyệt có giọng tiếng Anh để thi phần nghe." : "Trình duyệt không hỗ trợ giọng đọc. Mở lời thoại để làm bài.";
  } else if (block.sequence?.done) { play.hidden = true; play.disabled = true; note.textContent = "Đã nghe hết bài."; }
  else if (!block.checked) start();
  return { stop, toggle };
}
