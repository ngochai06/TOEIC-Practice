import { levels } from "../frontend/data/levels.js";

const items = [
  ["A1", "The office ___ at nine every day.", ["opens", "open", "opening"], 0],
  ["A1", "The meeting is in Room 204 at 10 a.m. Where is it?", ["At 10 a.m.", "In Room 204.", "On the fourth floor."], 1],
  ["A1", "Choose the sentence that asks for help.", ["I work on Fridays.", "The room is open.", "Can you help me?"], 2],
  ["A2", "We open at eight on weekdays and ten on Saturdays. When can you visit on a Saturday?", ["At 8 a.m.", "At 9 a.m.", "At 10 a.m."], 2],
  ["A2", "Which reply clearly confirms the appointment?", ["Yes, Tuesday at three works for me.", "Tuesday might have been better.", "Please make an appointment first."], 0],
  ["A2", "I'm writing ___ the delivery address.", ["confirm", "to confirm", "for confirm"], 1],
  ["B1", "We ran out of paper yesterday. What happened?", ["We stopped buying paper.", "There was no paper left.", "We moved the paper outside."], 1],
  ["B1", "Could you let me know ___?", ["when the package will arrive", "when will the package arrive", "the package will arrive when"], 0],
  ["B1", "You cannot attend tomorrow's workshop. Which response explains the problem and proposes a practical next step?", ["Thanks. I'll see what I can do.", "I hope the workshop goes well.", "I have a client meeting then. Could I attend Friday's session instead?"], 2],
  ["B2", "The new system is more efficient, ___ it requires additional training.", ["therefore", "although", "unless"], 1],
  ["B2", "The vendor offered to waive the delivery fee. What does that mean?", ["The vendor will remove the charge.", "The vendor will postpone collecting it.", "The vendor will include it in a new invoice."], 0],
  ["B2", "Which sentence supports the claim that a shared calendar helps teams?", ["In my opinion, calendars are important.", "Some people use paper calendars.", "It shows when others are free, which reduces the number of messages needed to schedule a meeting."], 2],
  ["C1", "The proposal is feasible provided that we can secure funding by May. Which statement follows?", ["Funding has already been secured.", "The proposal can work if funding is secured in time.", "The proposal will proceed regardless of funding."], 1],
  ["C1", "Which version states the trade-off most precisely?", ["The policy may reduce delays, but its benefits depend on how consistently teams use it.", "The policy is very good and has some bad things.", "We should always use the policy because delays are bad."], 0],
  ["C1", "The figures suggest the trial improved retention, but the sample was small. Which summary preserves the writer's degree of certainty?", ["The trial had no effect on retention.", "The trial proved the new policy worked.", "The trial appears promising, but the evidence is limited."], 2]
];

export const placementQuestions = items.map(([, question, choices], id) => ({ id, question, choices }));

export function assessPlacement(answers) {
  if (!Array.isArray(answers) || answers.length !== items.length || answers.some(answer => !Number.isInteger(answer) || answer < 0 || answer > 2)) return null;
  const score = items.filter((item, index) => item[3] === answers[index]).length;
  let level = "A1";
  for (const band of levels) {
    const correct = items.filter((item, index) => item[0] === band && item[3] === answers[index]).length;
    if (correct < 2) break;
    level = band;
  }
  return { level, score, total: items.length };
}
