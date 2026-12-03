import { groups } from "../data/vocabulary.js";
import { byId, read, save } from "./common.js";
export function initCards() {
  const deck = byId("deck");
  const records = read("cards", {});
  const cards = groups.flatMap(group => group.words.map(([term, translation, example]) => ({ group, term, translation, example })));
  deck.add(new Option("Tất cả dạng câu", "all"));
  for (const group of groups) deck.add(new Option(group.label, group.id));
  const initial = new URLSearchParams(location.search).get("deck");
  if (groups.some(group => group.id === initial)) deck.value = initial;
  let card;
  let timer;
  function render() {
    clearTimeout(timer);
    const now = Date.now();
    const pool = cards.filter(c => deck.value === "all" || c.group.id === deck.value);
    const due = pool.filter(c => (records[c.term]?.due || 0) <= now);
    card = due[0];
    byId("card-count").textContent = due.length + " / " + pool.length + " thẻ đến lượt";
    byId("group-label").textContent = card?.group.label || "Đã hoàn thành lượt ôn";
    byId("term").textContent = card?.term || "Hẹn gặp lại!";
    byId("translation").textContent = card?.translation || "";
    byId("example").textContent = card?.example || "";
    byId("meaning").hidden = byId("again").hidden = byId("remember").hidden = true;
    byId("reveal").hidden = !card;
    byId("due-note").textContent = "";
    if (!card) {
      const next = Math.min(...pool.map(c => records[c.term].due));
      byId("due-note").textContent = "Lượt ôn tiếp theo lúc " + new Date(next).toLocaleString("vi-VN");
      timer = setTimeout(render, Math.min(next - now + 100, 86400000));
    }
  }
  function rate(remembered) {
    const stage = remembered ? Math.min(4, (records[card.term]?.stage || 0) + 1) : 0;
    const delay = remembered ? [1,3,7,14][stage-1] * 86400000 : 600000;
    records[card.term] = { stage, due: Date.now() + delay };
    save("cards", records);
    render();
  }
  byId("reveal").onclick = () => {
    byId("reveal").hidden = true;
    byId("meaning").hidden = byId("remember").hidden = byId("again").hidden = false;
  };
  byId("again").onclick = () => rate(false);
  byId("remember").onclick = () => rate(true);
  deck.onchange = render;
  render();
}
