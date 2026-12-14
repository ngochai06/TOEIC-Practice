export function canSpeak() {
  return Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
}

function englishVoices() {
  return window.speechSynthesis.getVoices().filter(voice => /^en\b/i.test(voice.lang));
}

export function fillEnglishVoices(select, note) {
  if (!canSpeak()) {
    select.disabled = true;
    note.textContent = "Trình duyệt này chưa hỗ trợ đọc câu mẫu.";
    return;
  }
  function refresh() {
    const selected = select.value;
    const voices = englishVoices();
    select.replaceChildren(new Option("Giọng mặc định", ""), ...voices.map(voice => new Option(`${voice.name} · ${voice.lang}`, voice.voiceURI)));
    select.value = voices.some(voice => voice.voiceURI === selected) ? selected : "";
    note.textContent = voices.length < 2 ? "Cài thêm giọng tiếng Anh trên thiết bị để có nhiều lựa chọn." : "";
  }
  window.speechSynthesis.addEventListener("voiceschanged", refresh);
  refresh();
}

export function speakEnglish(text, rate, status, voiceId, onError) {
  if (!canSpeak()) {
    status.textContent = "Trình duyệt này chưa hỗ trợ đọc câu mẫu.";
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = englishVoices();
  utterance.voice = voices.find(voice => voice.voiceURI === voiceId) ?? voices.find(voice => voice.lang === "en-US") ?? voices[0] ?? null;
  utterance.lang = utterance.voice?.lang || "en-US";
  utterance.rate = rate;
  utterance.onerror = ({ error }) => {
    if (error !== "canceled" && error !== "interrupted") {
      if (onError) return onError(error);
      status.textContent = "Không phát được giọng mẫu. Hãy kiểm tra giọng tiếng Anh trên thiết bị.";
    }
  };
  status.textContent = "";
  speechSynthesis.speak(utterance);
}
