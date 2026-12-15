import { openExams } from "./lr-exams.js";
import { startSprint } from "./lr-sprint.js";
import { byId, element as el, read, save } from "./common.js";
import { learning } from "./learning-client.js";
import { icon } from "./navigation.js";
import { listeningPlayer } from "./lr-player.js";
import { groups, groupById, parts, questions, letter, checkBlock, isCorrect, score, createRun,
  dayKey, practiceName, pending, validRun } from "./lr-practice.js";

const zone = () => learning.profile?.zone;
const today = () => dayKey(zone());
const stats = () => read("lr-stats", {});
const log = () => read("lr-log", []);
const modes = ["daily", "mix", "retry", ...parts.map(p => String(p.part))];
const remaining = marks => questions.filter(q => pending(marks, q)).length;
const key = mode => "lr-run." + mode;

function load(mode) {
  const run = read(key(mode), null);
  if (run?.mode !== mode || !validRun(run) || (mode === "daily" && run.date !== today())) return null;
  return run;
}

function grade(run) {
  const marks = stats();
  const now = Date.now();
  if (!checkBlock(run, marks, now)) return false;
  save("lr-stats", marks);
  recordDay(now);
  return true;
}

function recordDay(now) {
  const activity = read("lr-activity", []);
  const date = dayKey(zone(), now);
  if (!activity.some(t => dayKey(zone(), t) === date)) save("lr-activity", [...activity, now].sort((a, b) => a - b));
}

function logResult(result) {
  save("lr-log", [{ ...result, date: today(), time: Date.now() }, ...log()].slice(0, 30));
}

function link(mode, label, style = "button primary") {
  const a = el("a", label, style);
  a.href = mode ? "#lr/" + mode : "#lr";
  return a;
}

function title(symbol, text) {
  const h = el("h2");
  h.append(icon(symbol), text);
  return h;
}

function dashboard(root) {
  const marks = stats();
  const attempts = log();
  const count = remaining(marks);
  const daily = attempts.find(a => a.mode === "daily" && a.date === today());
  const featured = el("section", undefined, "lr-feature");
  const copy = el("div");
  const main = link("daily", load("daily") ? "Học tiếp" : daily ? "Chơi lại" : "Bắt đầu", "button");
  main.append(icon("arrow"));
  copy.append(el("span", "THỬ THÁCH HÔM NAY", "lr-kicker"), el("h2", "10 câu nghe & đọc"),
    el("p", daily ? "Lần gần nhất đúng " + daily.correct + "/10 · Ngày mai có đề mới" : "5 câu nghe · 5 câu đọc · Đổi đề mỗi ngày"), main);
  const trophy = el("img");
  Object.assign(trophy, { src: "./assets/lr-cup.svg", width: 240, height: 208, alt: "" });
  featured.append(copy, trophy);

  const seen = questions.filter(q => marks[q.id]);
  const learned = seen.length - count;
  const progress = el("section", undefined, "card lr-progress");
  const meter = el("progress");
  meter.max = questions.length;
  meter.value = learned;
  meter.setAttribute("aria-label", "Số câu tự làm đúng ở lần gần nhất");
  const retry = link("retry", "Ôn " + count + " câu", "button subtle");
  if (load("retry")) retry.textContent = "Tiếp tục ôn";
  else if (!count) {
    retry.removeAttribute("href");
    retry.setAttribute("aria-disabled", "true");
    retry.textContent = "Chưa có câu cần ôn";
  }
  progress.append(title("chart", "Tiến độ của bạn"), el("strong", learned + " / " + questions.length), meter,
    el("p", "Câu tự làm đúng · " + (questions.length - seen.length) + " câu chưa gặp"), retry);
  const banner = el("div", undefined, "lr-banner");
  banner.append(featured, progress);

  const heading = el("div", undefined, "lr-heading");
  const intro = el("div");
  intro.append(el("span", "TOEIC · PART 1–7", "lr-kicker"), el("h1", "Listening & Reading"));
  const mix = link("mix", load("mix") ? "Tiếp tục đề trộn" : "Trộn 10 câu", "button subtle");
  mix.prepend(icon("cards"));
  const actions = el("div", undefined, "lr-controls");
  const exams = link("exams", "Thi thử 200 câu");
  exams.prepend(icon("clock"));
  actions.append(mix, exams);
  heading.append(intro, actions);
  root.replaceChildren(heading, banner);

  const columns = el("div", undefined, "lr-columns");
  for (const listening of [true, false]) {
    const column = el("section", undefined, "card lr-column " + (listening ? "lr-blue" : "lr-green"));
    column.append(title(listening ? "headphones" : "book", listening ? "Listening" : "Reading"));
    for (const { part, name, description } of parts.filter(p => (p.part <= 4) === listening)) {
      const pool = groups.filter(g => g.part === part).flatMap(g => g.questions);
      const solved = pool.filter(q => marks[q.id] && !pending(marks, q)).length;
      const a = link(String(part), undefined, "lr-part");
      const label = el("span");
      const active = load(String(part));
      label.append(el("strong", name), el("small", active ? "Tiếp tục · Đã chấm " + score(active).answered + "/" + score(active).total : description));
      a.append(el("b", "P" + part), label, el("small", solved + "/" + pool.length), icon("arrow"));
      column.append(a);
    }
    if (!listening) {
      const race = link("sprint", undefined, "lr-race");
      const label = el("span");
      label.append(el("strong", "Đua 60 giây"), el("small", "Part 5 · Kỷ lục " + read("lr-record", 0) + " câu đúng"));
      race.append(icon("clock"), label, el("b", "Chơi ngay"));
      column.append(race);
    }
    columns.append(column);
  }
  root.append(columns);
  const history = el("section", undefined, "card lr-log");
  history.append(title("clock", "Lượt luyện gần đây"));
  if (!attempts.length) history.append(el("p", "Hoàn thành một lượt để xem kết quả. Câu sai hoặc dùng lời thoại sẽ được đưa vào mục ôn."));
  for (const entry of attempts.slice(0, 6)) {
    const row = el("div");
    row.append(el("span", practiceName(entry.mode)), el("small", new Date(entry.time).toLocaleDateString("vi-VN", {timeZone: zone()})),
      el("strong", entry.correct + "/" + entry.total), el("small", entry.aided + " gợi ý"));
    history.append(row);
  }
  root.append(history);
}

function material(panel, group, block, hint) {
  if (group.photo) {
    const img = el("img", undefined, "lr-photo");
    Object.assign(img, { src: "./assets/" + group.photo + ".jpg", alt: group.title });
    panel.append(img);
  }
  if (group.graphic) {
    const table = el("table", undefined, "exam-graphic");
    table.lang = "en";
    for (const [i, row] of group.graphic.entries()) {
      const tr = el("tr");
      for (const [col, value] of row.entries()) {
        const cell = el(i ? "td" : "th", value);
        if (i && col && group.graphic[0][col] === "Bookings") {
          const valueBar = el("progress");
          valueBar.max = Math.max(...group.graphic.slice(1).map(r => Number(r[col])));
          valueBar.value = Number(value);
          valueBar.setAttribute("aria-label", row[0]);
          cell.append(valueBar);
        }
        tr.append(cell);
      }
      table.append(tr);
    }
    panel.append(table);
  }
  if (group.part < 5) return listeningPlayer(panel, group, block, hint);
  for (const [heading, body] of group.docs || []) {
    const doc = el("article", undefined, "lr-doc");
    doc.lang = "en";
    doc.append(el("h3", heading));
    const passage = el("p");
    for (const fragment of body.split(/(\[\d+\])/g)) {
      const index = Number(fragment.slice(1, -1)) - 1;
      if (!/^\[\d+\]$/.test(fragment)) passage.append(fragment);
      else {
        const q = group.questions[index];
        const item = block.items.find(i => i.id === q.id);
        passage.append(el("mark", block.checked || !item ? q.choices[0] : fragment + " ____"));
      }
    }
    doc.append(passage);
    panel.append(doc);
  }
}

function questionCard(group, block, item, n, onChange) {
  const q = group.questions.find(q => q.id === item.id);
  const field = el("fieldset", undefined, "lr-question");
  const legend = el("legend");
  const prompt = el("span", q.prompt);
  if ([3, 4, 5, 7].includes(group.part)) prompt.lang = "en";
  legend.append(el("small", "Câu " + n), prompt);
  field.append(legend);
  const blind = group.part < 3 && !block.checked;
  const choices = el("div", undefined, blind ? "lr-choices lr-blind" : "lr-choices");
  item.order.forEach((choice, i) => {
    const label = el("label");
    const input = el("input");
    Object.assign(input, { type: "radio", name: "lr-" + q.id, value: i, checked: item.answer === i, disabled: block.checked });
    input.onchange = () => { item.answer = i; onChange(); };
    label.append(input, el("b", letter(i)));
    if (!blind) {
      const english = el("span", q.choices[choice]);
      english.lang = "en";
      label.append(english);
    }
    if (block.checked && !choice) { label.className = "lr-right"; label.append(icon("check")); }
    else if (block.checked && item.answer === i) label.className = "lr-wrong";
    choices.append(label);
  });
  field.append(choices);
  if (block.checked) {
    const explanation = el("div", undefined, "lr-explain");
    const result = isCorrect(item) ? "Đúng" + (block.aided ? " · Có gợi ý" : "") :
      (item.answer == null ? "Bỏ trống" : "Bạn chọn " + letter(item.answer)) + " · Đáp án " + letter(item.order.indexOf(0));
    explanation.append(el("strong", result), el("p", q.why));
    field.append(explanation);
  }
  return field;
}

export function initLR() {
  const root = byId("lr");
  let run, player, stopSprint, exam;
  function leave() {
    exam?.dispose();
    exam = null;
    stopSprint?.();
    stopSprint = null;
    player?.stop();
    player = null;
    root.replaceChildren();
  }
  function persist() { save(key(run.mode), run); }
  function finish() {
    leave();
    const result = score(run);
    const summary = el("section", undefined, "card lr-summary");
    const back = link("", "Về kho luyện", "button subtle");
    const replay = el("button", run.mode === "daily" ? "Chơi lại" : "Luyện lượt mới", "button primary");
    replay.onclick = () => open(run.mode);
    const actions = el("div", undefined, "lr-controls");
    const due = remaining(stats());
    actions.append(back);
    if (run.mode !== "retry" || due) actions.append(replay);
    if (due && run.mode !== "retry") actions.append(link("retry", "Ôn " + due + " câu"));
    summary.append(el("span", practiceName(run.mode), "lr-kicker"), el("h1", result.correct + " / " + result.total + " câu đúng"),
      el("p", "Chuỗi tự làm đúng dài nhất: " + result.best + " · Dùng gợi ý: " + result.aided),
      el("p", due ? "Kho ôn còn " + due + " câu sai hoặc đã dùng lời thoại." : "Bạn đã xử lý hết các câu cần ôn."), actions);
    root.append(summary);
    window.scrollTo(0, 0);
    back.focus({ preventScroll: true });
  }
  function render() {
    leave();
    const block = run.blocks[run.index];
    const group = groupById.get(block.group);
    const result = score(run);
    const first = result.answered - (block.checked ? block.items.length : 0) + 1;
    const last = run.index === run.blocks.length - 1;
    const heading = el("div", undefined, "lr-heading");
    const text = el("div");
    const part = parts[group.part - 1];
    text.append(link("", "← Listening & Reading", "lr-back"), el("h1", "Part " + group.part + " · " + part.name));
    const scoreline = el("strong", result.correct + "/" + result.total + " đúng · Chuỗi " + result.streak, "lr-live");
    scoreline.prepend(icon("flame"));
    heading.append(text, scoreline);
    const progress = el("div", undefined, "lr-track");
    for (const step of run.blocks) {
      for (const item of step.items) progress.append(el("span", "", step.checked ?
        (!isCorrect(item) ? "miss" : step.aided ? "help" : "hit") : step === block ? "current" : ""));
    }
    const layout = el("div", undefined, "lr-session" + (group.part === 5 ? " lr-single" : ""));
    const panel = el("section", undefined, "card lr-source");
    const form = el("form", undefined, "card lr-quiz");
    const meta = el("div", practiceName(run.mode) + " · Nhóm " + (run.index + 1) + "/" + run.blocks.length, "lr-kicker");
    form.append(meta);
    const action = el("button", block.checked ? last ? "Xem kết quả" : "Tiếp theo" : "Kiểm tra", "button primary");
    const status = el("small", undefined, "lr-message");
    status.setAttribute("role", "status");
    function update() {
      const done = block.items.filter(item => item.answer !== null).length;
      action.disabled = done !== block.items.length;
      status.textContent = block.checked ? "Đúng " + block.items.filter(isCorrect).length + "/" + done + " câu" :
        (block.aided ? "Đã dùng gợi ý · " : "") + "Đã chọn " + done + "/" + block.items.length;
    }
    function changed() { persist(); update(); }
    if (group.part !== 5) {
      panel.append(title(group.part < 5 ? "headphones" : "book", group.title));
      layout.append(panel);
    }
    block.items.forEach((item, i) => form.append(questionCard(group, block, item, first + i, changed)));
    const footer = el("div", undefined, "lr-footer");
    footer.append(status, action);
    form.append(footer);
    layout.append(form);
    root.append(heading, progress, layout);
    update();
    player = material(panel, group, block, changed);
    form.onsubmit = event => {
      event.preventDefault();
      if (action.disabled) return;
      if (block.checked) {
        if (last) { finish(); return; }
        run.index++;
        persist();
      } else {
        if (!grade(run)) return;
        if (last) {
          logResult({ ...score(run), mode: run.mode });
          save(key(run.mode), null);
        } else persist();
      }
      render();
    };
    window.scrollTo(0, 0);
    form.tabIndex = -1;
    form.focus({ preventScroll: true });
  }
  function open(mode, branch) {
    leave();
    if (mode === "exams") {
      exam = openExams(root, branch, { link, material, questionCard, recordDay });
      return;
    }
    if (mode === "sprint") {
      stopSprint = startSprint(root, { today, grade, logResult, back: link("", "← Listening & Reading", "lr-back") });
      return;
    }
    run = modes.includes(mode) && (load(mode) || createRun(mode, stats(), today()));
    if (!run) {
      dashboard(root);
      window.scrollTo(0, 0);
      return;
    }
    persist();
    render();
  }
  return { open, leave, toggle: () => exam ? exam.toggle() : player?.toggle() };
}
