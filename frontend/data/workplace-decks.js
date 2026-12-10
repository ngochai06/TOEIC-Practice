import { levels } from "./levels.js";
import { workplaceLexicon } from "./workplace-lexicon.js";
import { workplaceReference } from "./workplace-reference.js";

export const workplaceDecks = workplaceLexicon.map(([themeId, label, content]) => ({
  id: `workplace-${themeId}`,
  themeId,
  label,
  words: content.trim().split("\n").map(line => {
    const [term, suggested, meaning, example, exampleVi] = line.split("|");
    const [ipa, referenceLevel] = workplaceReference[term];
    const level = levels[Math.max(levels.indexOf(suggested), levels.indexOf(referenceLevel))];
    return [term, meaning, example, exampleVi, ipa, level, referenceLevel];
  })
}));

const legacyTheme = {
  foundation: "schedules", office: "schedules", email: "correspondence", hiring: "recruitment",
  customers: "service", travel: "business-travel", logistics: "shipping", finance: "billing", events: "events",
  "s-read": "facilities", "s-picture": "facilities", "s-respond": "workplace-policy",
  "s-info": "events", "s-opinion": "projects", "w-picture": "facilities", "w-email": "correspondence",
  "w-essay": "workplace-policy", "speaking-opinions": "projects", "speaking-interactions": "meetings",
  "writing-email-tone": "correspondence", "writing-email-actions": "service",
  "writing-essay-links": "projects", "workplace-arguments": "workplace-policy",
  "b2-position": "workplace-policy", "b2-discussion": "meetings", "b2-options": "technology",
  "b1-commute": "business-travel", "b1-welcome": "recruitment", "b1-meeting": "meetings",
  "b1-delivery": "shipping", "b1-report": "projects", "b1-billing": "billing",
  "b2-requests": "orders", "b2-remedies": "service", "b2-evidence": "training"
};

export const themeForDeck = id => id.startsWith("workplace-") && id !== "workplace-arguments"
  ? id.slice("workplace-".length) : legacyTheme[id];
