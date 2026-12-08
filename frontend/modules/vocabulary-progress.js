import { vocabulary } from "../data/vocabulary.js";
import { read, save } from "./common.js";

function searchable(value) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
}

export function filterVocabulary(deckId, search) {
  const query = searchable(search.trim());
  return vocabulary.filter(item => (deckId === "all" || item.deckId === deckId) &&
    (!query || searchable(item.term).includes(query) || searchable(item.meaning).includes(query)));
}

export function learnedTerms() {
  const reviewed = read("cards", {});
  const overrides = read("learned", {});
  return new Set(vocabulary.filter(item => overrides[item.term] ?? Boolean(reviewed[item.term])).map(item => item.term));
}

export function setLearned(term, learned) {
  const overrides = read("learned", {});
  save("learned", { ...overrides, [term]: learned });
}
