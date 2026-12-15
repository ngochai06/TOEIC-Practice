import { listeningGroups } from "../data/lr-listening.js";
import { readingGroups } from "../data/lr-reading.js";

export const parts = [
  ["Mô tả hình", "Chọn câu mô tả đúng hình", 4],
  ["Hỏi đáp", "Nghe và chọn lời hồi đáp", 5],
  ["Hội thoại", "Tìm chi tiết qua hai giọng nói", 2],
  ["Bài nói ngắn", "Thông báo, tin nhắn và quảng cáo", 2],
  ["Hoàn thành câu", "Ngữ pháp và cách dùng từ", 6],
  ["Hoàn thành đoạn", "Điền từ và câu theo ngữ cảnh", 1],
  ["Đọc hiểu", "Email, tin nhắn và nhiều văn bản", 1]
].map(([name, description, size], i) => ({ part: i + 1, name, description, size }));

// Keep group positions stable when adding content. Only append to each part.
const counts = Array(8).fill(0);
export const groups = [...listeningGroups, ...readingGroups].map(({ rows, ...data }) => {
  const id = data.part + "-" + (++counts[data.part]);
  const questions = rows.map(([prompt, ...choices], i) => {
    const why = choices.pop();
    return { id: id + "-" + i, prompt, choices, why };
  });
  return { ...data, id, questions };
});
export const groupById = new Map(groups.map(group => [group.id, group]));
export const questions = groups.flatMap(group => group.questions);
export const letter = i => "ABCD"[i];
export const practiceName = mode => ({ sprint: "Đua 60 giây", daily: "Thử thách hôm nay", mix: "Đổi gió", retry: "Ôn câu sai" })[mode] ||
  "Part " + mode + " · " + parts[Number(mode) - 1]?.name;

export function dayKey(zone, now = Date.now()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short" }).format(now);
}

function shuffle(input, random) {
  const values = [...input];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

export function pending(stats, q) {
  const mark = stats[q.id];
  return mark && (!mark.correct || mark.aided);
}

export function createRun(mode, stats, date, random = Math.random) {
  const daily = mode === "daily";
  const day = Date.parse(date) / 86400000;
  let seed = day;
  if (daily) random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  function pick(part, n = 1) {
    const pool = groups.filter(g => g.part === part);
    if (daily) return Array.from({ length: n }, (_, i) => pool[(day + i) % pool.length]);
    const last = group => Math.min(...group.questions.map(q => stats[q.id]?.time || 0));
    return shuffle(pool, random).sort((a, b) => last(a) - last(b)).slice(0, n);
  }
  let selected;
  if (mode === "sprint") {
    selected = pick(5, groups.length);
  } else if (mode === "retry") {
    selected = shuffle(groups.filter(g => g.questions.some(q => pending(stats, q))), random).slice(0, 6);
  } else if (daily || mode === "mix") {
    const long = pick((daily ? Math.floor(day / 2) % 2 : random() < .5) ? 7 : 6);
    const spoken = pick((daily ? day % 2 : random() < .5) ? 3 : 4);
    // One photo, one response, a conversation/talk and enough reading to make ten.
    selected = [...pick(1), ...pick(2), ...spoken, ...pick(5, 5 - long[0].questions.length), ...long];
    if (!daily) selected = shuffle(selected, random);
  } else {
    const part = parts.find(p => String(p.part) === mode);
    if (!part) return null;
    selected = pick(part.part, part.size);
  }
  if (!selected.length) return null;
  const blocks = selected.map(group => ({
    group: group.id, checked: false, aided: false,
    items: group.questions.filter(q => mode !== "retry" || pending(stats, q)).map(q => ({
      id: q.id, order: shuffle(q.choices.keys(), random), answer: null
    }))
  }));
  return { date, mode, blocks, index: 0 };
}

export function validRun(run) {
  return !!run?.blocks?.[run.index] && Array.isArray(run.blocks) && run.blocks.every(block => {
    const group = groupById.get(block?.group);
    return group && Array.isArray(block.items) && block.items.length && block.items.every(item => {
      const q = group.questions.find(q => q.id === item?.id);
      return q && Array.isArray(item.order) && [...item.order].sort().join("") === (q.choices.length === 3 ? "012" : "0123");
    });
  });
}

export const isCorrect = item => item.order[item.answer] === 0;

export function checkBlock(run, stats, now = Date.now()) {
  const block = run.blocks[run.index];
  if (block.checked || block.items.some(item => !Number.isInteger(item.answer) || item.order[item.answer] == null)) return false;
  block.checked = true;
  for (const item of block.items) {
    stats[item.id] = { correct: isCorrect(item), aided: block.aided, time: now };
  }
  return true;
}

export function score(run) {
  let correct = 0, answered = 0, total = 0, aided = 0, streak = 0, best = 0;
  for (const block of run.blocks) {
    total += block.items.length;
    if (!block.checked) continue;
    for (const item of block.items) {
      answered++;
      if (block.aided) aided++;
      if (isCorrect(item)) correct++;
      streak = isCorrect(item) && !block.aided ? streak + 1 : 0;
      best = Math.max(best, streak);
    }
  }
  return { correct, answered, total, aided, streak, best };
}

export function scriptLines(group, block) {
  const lines = (group.audio || []).map((text, i) => ({
    text, label: group.part === 3 ? "ABC"[group.speakers?.[i] ?? (i % 2)] : "", voice: group.speakers?.[i] ?? (i % 2)
  }));
  if (group.part < 3) {
    block.items[0].order.forEach((key, i) => lines.push({
      label: letter(i), text: group.questions[0].choices[key], voice: group.part === 2 ? 1 : 0, choice: true
    }));
  }
  return lines;
}
