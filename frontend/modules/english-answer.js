export function englishWords(text) {
  return text.toLowerCase().replace(/[‘’']/g, "").match(/[a-z0-9]+/g) ?? [];
}

export function sameEnglishWords(actual, expected) {
  return englishWords(actual).join(" ") === englishWords(expected).join(" ");
}

export function dictationDifference(actual, expected) {
  const typed = englishWords(actual);
  const reference = englishWords(expected);
  // Align matching words in order so one omission does not mark every word after it wrong.
  const lengths = Array.from({ length: reference.length + 1 }, () => new Uint16Array(typed.length + 1));
  for (let i = reference.length - 1; i >= 0; i--) {
    for (let j = typed.length - 1; j >= 0; j--) {
      lengths[i][j] = reference[i] === typed[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }
  const missing = [];
  const extra = [];
  let i = 0;
  let j = 0;
  while (i < reference.length && j < typed.length) {
    if (reference[i] === typed[j]) { i++; j++; }
    else if (lengths[i + 1][j] >= lengths[i][j + 1]) missing.push(reference[i++]);
    else extra.push(typed[j++]);
  }
  return { missing: [...missing, ...reference.slice(i)], extra: [...extra, ...typed.slice(j)] };
}
