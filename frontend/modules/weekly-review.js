// Offer a targeted rewrite only for prompts that explicitly ask for confirmation.
export function confirmationPractice(attempts) {
  const latest = new Map();
  for (const a of [...attempts].sort((a,b) => b.savedAt - a.savedAt)) {
    if (a.mode === "writing" && !latest.has(a.prompt.id)) latest.set(a.prompt.id, a);
  }
  const candidates = [...latest.values()].filter(a => /(?:ask|request|seek).{0,55}confirm/i.test(a.prompt.instruction || "") &&
    !/\bconfirm(?:ation)?\b|let (?:me|us) know|does (?:that|this).{0,30}work|would .{0,50}(?:work|suit)|is that (?:ok|possible)/i.test(a.text));
  if (candidates.length < 2) return null;
  const attempt = candidates[0];
  const paragraphs = attempt.text.trim().split(/\n\s*\n/);
  const ending = paragraphs.reverse().find(p => !/^(best(?: regards)?|kind regards|regards|sincerely|thanks|thank you)[,!]?\s*(?:\n[^\n]*)?$/i.test(p.trim()));
  return ending ? { attempt, ending, count: candidates.length } : null;
}

export function weeklyReview(attempts, notes, now = Date.now()) {
  const since = now - 7 * 86400000;
  const recent = time => time >= since && time <= now;
  const work = attempts.filter(item => !item.conflictCopy && recent(item.savedAt));
  const previousWriting = attempts.filter(a => a.mode === "writing" && a.savedAt >= since - 7 * 86400000 && a.savedAt < since).length;
  const resolved = notes.filter(note => note.resolved && recent(note.updatedAt)).length;
  const pending = notes.filter(note => !note.resolved).map(note => ({
    note, count: (note.occurrences ?? []).filter(recent).length
  })).sort((a, b) => b.count - a.count || (b.note.updatedAt || 0) - (a.note.updatedAt || 0));
  return { previousWriting, writing: work.filter(a => a.mode === "writing").length,
    speaking: work.filter(a => a.mode === "speaking").length, resolved, rewrite: confirmationPractice(work), next: pending[0] };
}
