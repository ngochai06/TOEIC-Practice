import { vocabulary } from "./vocabulary.js";

// Some examples inflect the phrase or replace an article or placeholder.
const inContext = {
  "be scheduled to": "is scheduled to",
  "hand out": "handing out",
  "be stacked on": "are stacked on",
  "confirm availability": "confirm your availability",
  "meet a deadline": "meet the deadline",
  "reschedule a meeting": "reschedule the meeting",
  "clarify a point": "clarify one point",
  "keep someone informed": "keep you informed",
  "forward a message": "forward the message",
  "a prompt response": "prompt response",
  "revise a proposal": "revise the proposal",
  "cover a shift": "cover my shift",
  "conduct an interview": "conduct the final interview",
  "offer a promotion": "offered her a promotion",
  "handle a complaint": "handle your complaint",
  "exchange a product": "exchange the product",
  "resolve an issue": "resolve the issue",
  "a replacement part": "the replacement part",
  "escalate a request": "escalate your request",
  "travel expense": "travel expenses",
  "track a shipment": "track your shipment",
  "fulfill an order": "fulfill the order",
  "sign for a package": "sign for the package",
  "an overdue payment": "the overdue payment",
  "a price increase": "the price increase",
  "cater for dietary needs": "cater for your dietary needs",
  "a sign-up form": "the sign-up form",
  "set up a booth": "set up their booths"
};

export const clozeExercises = vocabulary.flatMap(item => {
  const phrase = inContext[item.term] ?? item.term;
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`\\b${escaped}\\b`, "i").exec(item.example);
  if (!match) return [];
  const answer = match[0];
  return [{ ...item, answer, prompt: item.example.slice(0, match.index) + "____" + item.example.slice(match.index + answer.length) }];
});
