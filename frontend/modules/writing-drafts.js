import { changedRecord, read, storageKey } from "./common.js";

const draftKey = promptId => "writing-draft." + promptId;

function editorId() {
  const key = storageKey("writing-editor-id");
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(key, id);
  return id;
}

export function readWritingDraft(promptId) {
  if (!promptId) return null;
  const draft = read(draftKey(promptId), null);
  if (!draft || draft.promptId !== promptId || typeof draft.text !== "string" ||
      typeof draft.id !== "string" || !Number.isFinite(draft.remaining) || draft.remaining < 0 ||
      !["writing", "review"].includes(draft.phase)) return null;
  return draft;
}

export function latestWritingDraft(prompts) {
  let latest = null;
  for (const prompt of prompts) {
    const draft = readWritingDraft(prompt.id);
    if (draft && (!latest || latest.updatedAt < draft.updatedAt)) latest = draft;
  }
  return latest;
}

export function writeWritingDraft(previous, { promptId, title, text, remaining, phase, feedback, reviewDetails, sections }) {
  const current = readWritingDraft(promptId);
  if (current?.id !== previous?.id || current?.revision !== previous?.revision) {
    throw new Error("Bản nháp đã thay đổi ở tab khác. Bạn vẫn có thể nộp và lưu bài đang viết ở đây.");
  }
  if (current && current.text === text && current.phase === phase && current.remaining === remaining && current.feedback === feedback &&
      JSON.stringify(current.sections) === JSON.stringify(sections) && JSON.stringify(current.reviewDetails) === JSON.stringify(reviewDetails)) return current;
  const revision = Number.isSafeInteger(previous?.revision) && previous.revision >= 0 ? previous.revision + 1 : 1;
  const draft = { promptId, title: title ?? previous?.title ?? null, text, remaining, phase, updatedAt: Date.now(),
    id: previous?.id ?? crypto.randomUUID(), revision, editorId: editorId(), ...(feedback ? { feedback } : {}),
    ...(reviewDetails ? { reviewDetails } : {}), ...(sections ? { sections } : {}) };
  localStorage.setItem(storageKey(draftKey(promptId)), JSON.stringify(draft));
  changedRecord("draft", promptId, draft);
  return draft;
}

export function removeWritingDraft(draft) {
  if (!draft) return;
  const current = readWritingDraft(draft.promptId);
  if (current?.id === draft.id && current.revision === draft.revision) {
    localStorage.removeItem(storageKey(draftKey(draft.promptId)));
    changedRecord("draft", draft.promptId, null);
  }
}
