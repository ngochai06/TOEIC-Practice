import { vocabulary } from "./vocabulary.js";
import { prompts } from "../prompts.js";

const byTerm = new Map(vocabulary.map(item => [item.term, item]));

const termsByPrompt = {
  s1: ["strike a balance", "make the most of", "in the long run"],
  s2: ["on-the-job training", "relevant experience", "a practical alternative"],
  s3: ["during peak hours", "within walking distance", "claim reimbursement"],
  s4: ["delegate tasks", "touch base", "meet a deadline"],
  w1: ["confirm availability", "prior registration", "provide further details"],
  w2: ["make a reservation", "make arrangements", "confirm availability"],
  w3: ["propose a new time", "please let me know", "apologize for the inconvenience"],
  w4: ["relevant experience", "event coordinator", "hand out"]
};

export function vocabularyForPrompt(id) {
  const prompt = Object.values(prompts).flat().find(item => item.id === id);
  return (prompt?.terms ?? termsByPrompt[id] ?? []).map(term => byTerm.get(term));
}
