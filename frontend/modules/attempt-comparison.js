import { element } from "./common.js";

export function sameExercise(left, right) {
  if (!left?.prompt || !right?.prompt || left.mode !== right.mode) return false;
  if (left.prompt.id && right.prompt.id) return left.prompt.id === right.prompt.id;
  return Boolean(left.prompt.title && left.prompt.title === right.prompt.title &&
    (left.prompt.question ?? left.prompt.message) === (right.prompt.question ?? right.prompt.message));
}

function sentences(text) {
  const blocks = (text || "").split(/\r?\n/).filter(line => line.trim());
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("en", { granularity: "sentence" }) : null;
  return blocks.flatMap(line => segmenter
    ? Array.from(segmenter.segment(line), item => item.segment.trim())
    : (line.match(/[^.!?]+[.!?]*|[.!?]+/g) ?? []).map(sentence => sentence.trim())
  ).filter(Boolean);
}

// Match unchanged sentences in order. Unmatched runs between those anchors contain edits.
export function sentenceChanges(before, after) {
  const original = sentences(before).map(text => ({ text, change: "removed" }));
  const revision = sentences(after).map(text => ({ text, change: "added" }));
  const positions = new Map();
  revision.forEach(({ text }, index) => {
    if (!positions.has(text)) positions.set(text, { indices: [], cursor: 0 });
    positions.get(text).indices.push(index);
  });
  let oldStart = 0;
  let newStart = 0;
  function pairEdits(oldEnd, newEnd) {
    const pairs = Math.min(oldEnd - oldStart, newEnd - newStart);
    for (let offset = 0; offset < pairs; offset++) {
      original[oldStart + offset].change = revision[newStart + offset].change = "edited";
    }
  }
  original.forEach((sentence, index) => {
    const match = positions.get(sentence.text);
    if (!match) return;
    while (match.cursor < match.indices.length && match.indices[match.cursor] < newStart) match.cursor++;
    const other = match.indices[match.cursor];
    if (other === undefined) return;
    pairEdits(index, other);
    sentence.change = revision[other].change = "same";
    oldStart = index + 1;
    newStart = other + 1;
    match.cursor++;
  });
  pairEdits(original.length, revision.length);
  return { original, revision };
}

const changeLabels = { edited: "Câu sửa", added: "Câu thêm", removed: "Câu bỏ" };

function writtenVersion(items) {
  const body = element("div", undefined, "compare-text");
  for (const { text, change } of items) {
    const line = element("p");
    if (change !== "same") line.append(element("small", changeLabels[change], "compare-label"));
    const sentence = element(change === "same" ? "span" : "mark", text);
    sentence.lang = "en";
    line.append(sentence);
    body.append(line);
  }
  return body;
}

export function comparisonPanel(attempt, previous, formatDate, players) {
  const panel = element("details", undefined, "attempt-comparison");
  panel.append(element("summary", "So sánh hai lần làm"));
  const label = element("label", "Đối chiếu với lần trước");
  const select = element("select");
  previous.forEach((item, index) => select.add(new Option(formatDate(item.savedAt), String(index))));
  label.append(select);
  const content = element("div");
  panel.append(label, content);
  let sounds = [];

  function release() {
    for (const player of sounds) {
      player.pause();
      const url = players.get(player);
      if (url) URL.revokeObjectURL(url);
      players.delete(player);
    }
    sounds = [];
  }

  function render() {
    release();
    const older = previous[Number(select.value)];
    const grid = element("div", undefined, "compare-grid");
    const columns = [older, attempt].map((item, index) => {
      const column = element("section");
      column.append(element("h4", index ? "Lần sau" : "Lần trước"), element("p", formatDate(item.savedAt), "history-meta"));
      if (item.feedback) {
        const feedback = element("details");
        feedback.append(element("summary", "Góp ý của lượt này"), element("div", item.feedback, "coach-copy"));
        column.append(feedback);
      }
      grid.append(column);
      return column;
    });
    content.replaceChildren(grid);
    if (attempt.mode === "writing") {
      const { original, revision } = sentenceChanges(older.text, attempt.text);
      columns[0].append(writtenVersion(original));
      columns[1].append(writtenVersion(revision));
      return;
    }
    for (const [index, item] of [older, attempt].entries()) {
      if (item.transcript) {
        const transcript = element("p", item.transcript, "saved-writing");
        transcript.lang = "en";
        columns[index].append(transcript);
      }
      if (!(item.audio instanceof Blob) || !item.audio.size) {
        if (!item.transcript) columns[index].append(element("p", "Bản ghi âm này không có dữ liệu."));
        continue;
      }
      const player = element("audio");
      player.controls = true;
      player.preload = "metadata";
      player.setAttribute("aria-label", index ? "Nghe lần sau" : "Nghe lần trước");
      const url = URL.createObjectURL(item.audio);
      player.src = url;
      players.set(player, url);
      sounds.push(player);
      columns[index].append(player);
    }
    if (sounds.length !== 2) return;
    const [first, second] = sounds;
    const play = element("button", "Nghe nối tiếp hai lần", "button subtle");
    play.type = "button";
    const status = element("p", "", "practice-note");
    status.setAttribute("role", "status");
    let sequential = false;
    play.onclick = async () => {
      sequential = true;
      second.pause();
      first.currentTime = 0;
      try { await first.play(); status.textContent = "Đang nghe lần trước."; }
      catch { sequential = false; status.textContent = "Chưa phát được âm thanh. Hãy mở từng bản ghi."; }
    };
    first.onended = async () => {
      if (!sequential || !panel.open || !panel.isConnected) return;
      sequential = false;
      second.currentTime = 0;
      try { await second.play(); status.textContent = "Đang nghe lần sau."; }
      catch { status.textContent = "Bấm phát trên bản ghi lần sau để tiếp tục."; }
    };
    second.onended = () => { status.textContent = ""; };
    content.append(play, status);
  }

  panel.addEventListener("toggle", () => {
    if (panel.open) render();
    else { release(); content.replaceChildren(); }
  });
  select.onchange = render;
  return panel;
}
