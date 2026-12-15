import { element as el, read, save } from "./common.js";
import { formatClock, remainingSeconds } from "./clock.js";
import { createRun, groupById, isCorrect, letter, score } from "./lr-practice.js";

export function startSprint(root, { today, grade, logResult, back }) {
  let timer;
  function begin() {
    clearInterval(timer);
    const run = createRun("sprint", read("lr-stats", {}), today());
    const deadline = Date.now() + 60000;
    const card = el("section", undefined, "card lr-sprint");
    const head = el("div", undefined, "lr-heading");
    const time = el("strong", "01:00", "lr-time");
    time.setAttribute("role", "timer");
    const status = el("div", undefined, "lr-kicker");
    const prompt = el("h2");
    prompt.lang = "en";
    const choices = el("div", undefined, "lr-choices");
    const message = el("p", "Chọn đáp án để sang câu tiếp theo.", "lr-message");
    message.setAttribute("role", "status");
    head.append(el("h1", "Đua 60 giây"), time);
    card.append(head, status, prompt, choices, message);
    root.replaceChildren(back, card);
    window.scrollTo(0, 0);

    function finish() {
      clearInterval(timer);
      const { correct, answered, best } = score(run);
      const record = Math.max(read("lr-record", 0), correct);
      if (answered) {
        save("lr-record", record);
        logResult({ ...score(run), total: answered, mode: run.mode });
      }
      const again = el("button", "Chơi lại", "button primary");
      again.onclick = begin;
      const summary = el("div", undefined, "lr-heading");
      summary.append(el("h1", correct + " câu đúng"), again);
      card.replaceChildren(summary, el("p", "Đã trả lời " + answered + " câu · Chuỗi đúng dài nhất " + best + " · Kỷ lục " + record));
      for (const block of run.blocks.filter(b => b.checked)) {
        const item = block.items[0];
        const q = groupById.get(block.group).questions[0];
        const row = el("details", undefined, "lr-script");
        row.open = !isCorrect(item);
        row.append(el("summary", (row.open ? "Sai · " : "Đúng · ") + q.prompt),
          el("p", "Bạn chọn “" + q.choices[item.order[item.answer]] + "” · Đáp án “" + q.choices[0] + "”"),
          el("p", q.why));
        card.append(row);
      }
      window.scrollTo(0, 0);
      again.focus({ preventScroll: true });
    }
    function render() {
      const block = run.blocks[run.index];
      const item = block.items[0];
      const q = groupById.get(block.group).questions[0];
      const points = score(run);
      status.textContent = "Câu " + (run.index + 1) + " / " + points.total + " · " + points.correct + " đúng · Chuỗi " + points.streak;
      prompt.textContent = q.prompt;
      choices.replaceChildren();
      item.order.forEach((key, i) => {
        const button = el("button");
        button.lang = "en";
        button.append(el("b", letter(i)), el("span", q.choices[key]));
        button.onclick = () => {
          if (Date.now() >= deadline) return finish();
          item.answer = i;
          if (!grade(run)) return;
          message.textContent = isCorrect(item) ? "Chính xác! +1 điểm" : "Đáp án vừa rồi là “" + q.choices[0] + "”.";
          if (++run.index === run.blocks.length) return finish();
          render();
        };
        choices.append(button);
      });
      choices.firstChild.focus({ preventScroll: true });
    }
    timer = setInterval(() => {
      const left = remainingSeconds(deadline);
      time.textContent = formatClock(left);
      time.classList.toggle("urgent", left <= 10);
      if (!left) finish();
    }, 200);
    render();
  }
  begin();
  return () => clearInterval(timer);
}
