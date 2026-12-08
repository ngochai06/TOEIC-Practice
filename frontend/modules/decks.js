import { groups, subjectDecks } from "../data/vocabulary.js";

export function fillDeckSelect(select, { byTask = true } = {}) {
  select.add(new Option(byTask ? "Tất cả bộ thẻ" : "Tất cả chủ đề", "all"));
  if (!byTask) {
    for (const topic of subjectDecks.filter(deck => deck.words.some(word => word[3]))) select.add(new Option(topic.label, topic.id));
    return;
  }
  for (const [label, decks] of [["Theo chủ đề", subjectDecks], ["Theo dạng câu TOEIC", groups]]) {
    const category = document.createElement("optgroup");
    category.label = label;
    for (const deck of decks.filter(deck => deck.words.length)) category.append(new Option(deck.label, deck.id));
    if (category.childElementCount) select.append(category);
  }
  const initial = new URLSearchParams(location.search).get("deck");
  if (Array.from(select.options).some(option => option.value === initial)) select.value = initial;
}
