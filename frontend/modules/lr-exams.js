import { element as el, read, save, storageKey } from "./common.js";
import { parts } from "./lr-practice.js";
import { formatClock, remainingSeconds } from "./clock.js";
import { advance, begin, buildExam, correct, forms, result } from "./lr-exam-model.js";

const key = number => "lr-exam.v2." + number;
const name = number => "Đề " + String(number).padStart(2, "0");
const skill = ["Listening", "Reading"];
const box = cls => el("div", undefined, cls);
function button(label, action, cls = "button subtle") {
  const node = el("button", label, cls);
  node.type = "button";
  node.onclick = action;
  return node;
}

export function openExams(root, branch, { link, material, questionCard, recordDay }) {
  const number = Number(branch);
  const valid = forms.includes(number);
  const exam = valid && buildExam(number);
  let run, player, interval;
  const persist = () => save(key(number), run);
  const back = () => link("exams", "← Danh sách đề", "lr-back");
  const stop = () => {
    clearInterval(interval);
    player?.stop();
    player = null;
  };
  function reset() {
    stop();
    root.replaceChildren();
    window.scrollTo(0, 0);
  }
  function fetchRun(id) {
    const saved = read(key(id), null);
    if (saved && advance(saved)) {
      save(key(id), saved);
      if (saved.stage === 2) recordDay(saved.finished);
    }
    return saved;
  }
  function heading(parent, label, title) {
    const head = box("lr-heading");
    const text = el("div");
    text.append(label, el("h1", title));
    head.append(text);
    parent.append(head);
    return head;
  }
  function list() {
    reset();
    heading(root, link("", "← Listening & Reading", "lr-back"), "Thi thử 200 câu");
    const intro = box("exam-intro");
    intro.append(el("span", "5 ĐỀ TỰ BIÊN SOẠN · PART 1–7", "lr-kicker"), el("h2", "100 câu Listening · 100 câu Reading"),
      el("p", "45 phút nghe và 75 phút đọc. Chọn thi một lượt hoặc luyện có nghe lại. Bài làm tự lưu trên trình duyệt này."));
    root.append(intro);
    const rows = box("card exam-list");
    for (const id of forms) {
      const saved = fetchRun(id);
      const row = box("exam-row");
      const text = el("div");
      const done = saved?.stage === 2;
      const score = done && result(saved, buildExam(id).questions);
      const count = saved ? Object.keys(saved.answers).length : 0;
      const badge = el("b", String(id).padStart(2, "0"), "exam-id");
      text.append(el("strong", name(id)), el("small", done ?
        score.total + "/200 đúng · Nghe " + score.scores[0] + " · Đọc " + score.scores[1] :
        saved ? skill[saved.stage] + " · Đã chọn " + count + "/200" : "200 câu · 120 phút"));
      row.append(badge, text, link("exams/" + id, done ? "Kết quả" : saved ? "Tiếp tục" : "Vào đề", saved && !done ? "button primary" : "button subtle"));
      rows.append(row);
    }
    root.append(rows);
  }

  function ready() {
    reset();
    heading(root, back(), name(number) + " · Thi thử");
    const card = box("card exam-ready");
    card.append(el("h2", "Trước khi bắt đầu"));
    const list = el("ul");
    for (const text of [
      "Listening · 45 phút. Dùng giọng tiếng Anh của trình duyệt. Mỗi nhóm phát một lượt rồi tự chuyển. Hết nhóm cuối sẽ bắt đầu phần Đọc.",
      "Reading · 75 phút. Khi chuyển sang phần Đọc, đáp án phần Nghe sẽ bị khóa.",
      "Đồng hồ vẫn chạy khi rời trang. Hết giờ từng phần, hệ thống tự chuyển phần hoặc nộp bài.",
      "Bạn có thể đánh dấu câu để xem lại. Mỗi câu đúng tính một điểm, không quy đổi sang thang điểm TOEIC."
    ]) list.append(el("li", text));
    const option = el("label", undefined, "exam-mode");
    const flexible = el("input");
    flexible.type = "checkbox";
    flexible.id = "exam-flexible";
    option.append(flexible, "Chế độ luyện · Cho phép nghe lại và tự chuyển nhóm");
    card.append(list, option, button("Bắt đầu thi", () => {
      run = begin(number);
      run.strict = !flexible.checked;
      persist();
      render();
    }, "button primary exam-start"));
    root.append(card);
  }

  function summary() {
    reset();
    heading(root, back(), name(number) + " · Kết quả");
    const { byPart, scores, skipped, total } = result(run, exam.questions);
    const banner = box("exam-intro");
    banner.append(el("span", "ĐÃ NỘP · " + new Date(run.finished).toLocaleString("vi-VN"), "lr-kicker"),
      el("h2", total + "/200 câu đúng"), el("p", "Listening " + scores[0] + "/100 · Reading " + scores[1] + "/100"),
      el("p", (200 - total - skipped) + " câu sai · " + skipped + " câu bỏ trống · " + run.flags.length + " câu đánh dấu"));
    const actions = box("lr-controls");
    actions.append(button("Xem lại bài", () => render(1), "button primary"));
    if (total < 200) actions.append(button("Ôn câu sai và bỏ trống", () => review("miss")));
    if (run.flags.length) actions.append(button("Xem câu đánh dấu", () => review("flag")));
    actions.append(button("Thi lại", () => {
      if (confirm("Thi lại sẽ thay thế bài làm và kết quả đề này. Chọn lại chế độ thi?")) {
        ready();
      }
    }));
    const rows = box("card exam-list");
    byPart.forEach((p, i) => {
      const first = exam.questions.find(q => q.part === i + 1);
      const row = button("", () => render(first.n), "exam-row");
      row.append(el("b", "P" + (i + 1), "exam-id"), el("span", parts[i].name), el("strong", p.right + "/" + p.total + "  ›"));
      rows.append(row);
    });
    const skills = new Map();
    for (const q of exam.questions) {
      const stats = skills.get(q.skill) ?? { right: 0, tried: 0 };
      if (run.answers[q.n] != null) {
        stats.tried++;
        if (correct(run, q)) stats.right++;
      }
      skills.set(q.skill, stats);
    }
    const report = box("card exam-ready exam-skills");
    report.append(el("h2", "Kỹ năng cần luyện"), el("p", "Tỉ lệ đúng trên các câu đã trả lời · " + (run.strict ? "Thi một lượt" : "Luyện có nghe lại")));
    const ranked = [...skills].filter(([, s]) => s.tried > s.right)
      .sort(([, a], [, b]) => a.right / a.tried - b.right / b.tried);
    for (const [label, stat] of ranked) {
      const first = exam.questions.find(q => q.skill === label && run.answers[q.n] != null && !correct(run, q));
      const row = button("", () => render(first.n, "skill:" + label), "exam-row");
      row.append(el("span", label), el("strong", stat.right + "/" + stat.tried + "  ›"));
      report.append(row);
    }
    root.append(banner, actions);
    if (ranked.length) root.append(report);
    root.append(rows);
  }

  function review(filter) {
    const first = exam.questions.find(q => matches(q, filter));
    if (first) render(first.n, filter);
  }
  function matches(q, filter) {
    if (run.stage !== 2 && Math.floor((q.n - 1) / 100) !== run.stage) return false;
    if (filter.startsWith("skill:")) return q.skill === filter.slice(6) && run.answers[q.n] != null && !correct(run, q);
    if (filter === "flag") return run.flags.includes(q.n);
    if (filter === "miss") return !correct(run, q);
    if (filter === "blank") return run.answers[q.n] == null;
    return true;
  }
  function expired() {
    if (!advance(run)) return false;
    persist();
    if (run.stage === 2) {
      recordDay(run.finished);
      summary();
    } else render();
    return true;
  }
  function finish() {
    if (expired()) return;
    const left = exam.questions.filter(q => matches(q, "blank")).length;
    const prompt = run.stage ? "Nộp bài và xem kết quả?" : "Chuyển sang Reading? Bạn sẽ không thể sửa câu Listening nữa.";
    if (confirm(skill[run.stage] + " còn " + left + " câu trống. " + prompt) && !expired()) {
      advance(run, Date.now(), true);
      persist();
      if (run.stage === 2) {
        recordDay(run.finished);
        summary();
      } else render();
    }
  }

  function render(position = run.position, filter = "all", jump = false) {
    reset();
    const checked = run.stage === 2;
    const strict = run.strict && run.stage === 0;
    if (strict && position !== run.position) {
      run.cursor = 0;
      run.cueAt = null;
    }
    if (!checked) {
      if (expired()) return;
      run.position = position;
      persist();
    }
    const group = exam.groups[exam.questions[position - 1].index];
    const block = { checked, exam: true, items: group.questions.map(q => ({
      id: q.id, order: q.order, answer: run.answers[q.n] ?? null
    })) };
    const head = heading(root, checked ? button("← Kết quả", summary, "lr-back") : back(),
      "Part " + group.part + " · " + parts[group.part - 1].name);
    const end = run.stage ? "Nộp bài" : "Sang Reading";
    const timer = el("strong", "", "exam-clock");
    const count = el("span");
    const bar = box("exam-bar card");
    bar.append(el("b", name(number) + " · " + skill[Number(group.part > 4)]), count);
    if (!checked) {
      const tick = () => {
        if (expired()) return;
        const left = remainingSeconds(run.deadline);
        timer.textContent = formatClock(left);
        timer.classList.toggle("urgent", left <= 300);
      };
      timer.setAttribute("role", "timer");
      bar.append(timer, button(end, finish, "button subtle exam-finish"));
      interval = setInterval(tick, 500);
      tick();
    } else {
      head.append(el("span", filter.startsWith("skill:") ? filter.slice(6) : filter === "flag" ? "CÂU ĐÁNH DẤU" : filter === "miss" ? "CÂU SAI VÀ BỎ TRỐNG" : "XEM LẠI BÀI", "lr-kicker"));
    }
    const nav = el("details", undefined, "card exam-nav");
    const label = el("summary");
    const tools = box("exam-filters");
    const grid = box("exam-grid");
    nav.append(label, tools, grid);
    let selected = filter;
    function update() {
      const done = exam.questions.filter(q => matches(q, "all") && run.answers[q.n] != null).length;
      count.textContent = done + (checked ? "/200" : "/100") + " đã chọn";
      const flags = exam.questions.filter(q => matches(q, "flag")).length;
      label.textContent = "Danh sách câu hỏi · " + flags + " đánh dấu";
      tools.replaceChildren();
      grid.replaceChildren();
      const filters = [["all", "Tất cả"], checked ? ["miss", "Sai và trống"] : ["blank", "Chưa làm"], ["flag", "Đánh dấu"]];
      for (const [value, title] of filters) {
        const option = button(title, () => { selected = value; update(); }, "exam-chip");
        option.setAttribute("aria-pressed", selected === value);
        tools.append(option);
      }
      for (const q of exam.questions.filter(q => matches(q, selected))) {
        const item = button(String(q.n), () => render(q.n, checked ? selected : "all", true), "exam-cell");
        const state = run.answers[q.n] == null ? "blank" : checked ? correct(run, q) ? "right" : "wrong" : "answered";
        const flagged = run.flags.includes(q.n);
        item.disabled = strict;
        item.classList.add(state);
        item.classList.toggle("marked", flagged);
        if (q.index === group.index) item.setAttribute("aria-current", "true");
        const status = { blank: "bỏ trống", answered: "đã chọn", right: "đúng", wrong: "sai" };
        item.setAttribute("aria-label", "Câu " + q.n + " · " + status[state] + (flagged ? " · đánh dấu" : ""));
        grid.append(item);
      }
      if (!grid.childElementCount) grid.append(el("p", "Không có câu phù hợp."));
    }
    const layout = box("lr-session" + (group.part === 5 ? " lr-single" : ""));
    const source = box("card lr-source");
    const quiz = box("card lr-quiz");
    if (group.part !== 5) {
      source.append(el("h2", group.title));
      layout.append(source);
    }
    quiz.append(el("span", "Câu " + group.first + (group.questions.length > 1 ? "–" + group.questions.at(-1).n : "") + " / 200", "lr-kicker progress-title"));
    const fields = [];
    for (const [i, q] of group.questions.entries()) {
      const item = block.items[i];
      const card = questionCard(group, block, item, q.n, () => {
        if (expired()) return;
        run.answers[q.n] = item.answer;
        persist();
        update();
      });
      const flag = button("", () => {
        if (expired()) return;
        run.flags = run.flags.includes(q.n) ? run.flags.filter(n => n !== q.n) : [...run.flags, q.n];
        persist();
        setFlag();
        update();
      }, "exam-flag");
      function setFlag() {
        const active = run.flags.includes(q.n);
        flag.textContent = active ? "★ Đã đánh dấu" : "☆ Đánh dấu";
        flag.setAttribute("aria-pressed", active);
      }
      setFlag();
      if (checked) flag.disabled = true;
      if (!checked || run.flags.includes(q.n)) card.querySelector("legend small").append(flag);
      fields.push(card);
      quiz.append(card);
    }
    const footer = box("lr-footer");
    const relevant = exam.questions.filter(q => matches(q, filter));
    const prev = relevant.findLast(q => q.index < group.index);
    const next = relevant.find(q => q.index > group.index);
    const previous = button("← Trước", () => render(prev.n, filter));
    previous.disabled = strict || !prev;
    footer.append(previous, next ? button("Tiếp theo →", () => render(next.n, filter), "button primary exam-next") :
      button(checked ? "Kết quả" : end, checked ? summary : finish, "button primary"));
    quiz.append(footer);
    layout.append(quiz);
    root.append(bar, nav, layout);
    update();
    if (strict) {
      const action = footer.lastChild;
      action.disabled = true;
      const countdown = el("strong", "", "exam-cue");
      footer.replaceChild(countdown, previous);
      const step = () => {
        if (expired()) return;
        if (next) render(next.n);
        else {
          advance(run, Date.now(), true);
          persist();
          render();
        }
      };
      action.onclick = step;
      const showTime = () => {
        if (expired()) return;
        const left = remainingSeconds(run.cueAt);
        if (!left) return step();
        countdown.textContent = "Tự chuyển sau " + left + " giây";
      };
      block.sequence = {
        cursor: () => run.cursor || 0,
        save(cursor) { run.cursor = cursor; persist(); },
        error() { action.disabled = false; countdown.textContent = "Thử lại hoặc bỏ qua"; },
        done: !!run.cueAt,
        ended() {
          action.disabled = false;
          run.cueAt ??= Date.now() + (group.part < 3 ? 8000 : 12000);
          persist();
          clearInterval(interval);
          interval = setInterval(() => {
            const left = remainingSeconds(run.deadline);
            timer.textContent = formatClock(left);
            timer.classList.toggle("urgent", left <= 300);
            showTime();
          }, 500);
          countdown.textContent = "Đã phát một lượt";
        }
      };
      if (run.cueAt) block.sequence.ended();
    }
    player = material(source, group, block, () => {});
    if (jump && position !== group.first) fields[position - group.first].scrollIntoView({ block: "center" });
    else {
      quiz.tabIndex = -1;
      quiz.focus({ preventScroll: true });
    }
  }
  function restore() {
    if (!valid) return list();
    run = fetchRun(number);
    if (!run) ready();
    else if (run.stage === 2) summary();
    else render();
  }
  function sync(event) {
    if (event.key === null || forms.some(id => (!valid || number === id) && storageKey(key(id)) === event.key)) restore();
  }
  restore();
  window.addEventListener("storage", sync);
  return { toggle: () => player?.toggle(), dispose() { stop(); window.removeEventListener("storage", sync); } };
}
