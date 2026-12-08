export const levels = ["A1", "A2", "B1", "B2", "C1"];
export function fitsLevel(word, level) {
  return !level || (levels.includes(word.level) && levels.indexOf(word.level) <= levels.indexOf(level));
}
export const levelLabels = {
  A1: "Mới bắt đầu · câu và từ cơ bản", A2: "Sơ cấp · giao tiếp quen thuộc",
  B1: "Trung cấp · giải thích và xử lý công việc thường ngày",
  B2: "Trung cao cấp · lập luận và viết rõ theo ngữ cảnh",
  C1: "Nâng cao · diễn đạt chính xác trong tình huống phức tạp"
};

const deckLevel = {
  foundation: "A1", "w-picture": "A2", office: "A2", travel: "A2", "s-picture": "A2", "s-respond": "A2",
  "w-essay": "B2", "writing-essay-links": "B2", "workplace-arguments": "B2", finance: "B2"
};
const advanced = new Set(["acknowledge receipt", "escalate a request", "waive the fee", "allocate resources", "claim reimbursement", "outweigh the disadvantages", "ensure equal access"]);
const foundationA2 = new Set(["manager", "reply", "book", "closed"]);

export function estimatedLevel(deck, term) {
  if (deck === "foundation" && foundationA2.has(term)) return "A2";
  return advanced.has(term) ? "C1" : deckLevel[deck] ?? "B1";
}

export function dictionaryUrl(term) {
  return `https://dictionary.cambridge.org/search/english/direct/?q=${encodeURIComponent(term)}`;
}
