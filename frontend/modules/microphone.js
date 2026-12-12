export const microphoneAvailable = () => Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

export function releaseMicrophone(stream) {
  stream?.getTracks().forEach(track => track.stop());
}

export function captureAudio(stream) {
  const recorder = new MediaRecorder(stream);
  const chunks = [];
  let stopTimeout, fail;
  recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
  const result = new Promise((resolve, reject) => {
    fail = () => { clearTimeout(stopTimeout); reject(new Error("Bản ghi bị gián đoạn.")); };
    recorder.onstop = () => {
      clearTimeout(stopTimeout);
      resolve(new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type }));
    };
    recorder.onerror = fail;
  });
  recorder.start();
  return {
    get recording() { return recorder.state === "recording"; },
    stop() {
      if (recorder.state === "inactive") return;
      stopTimeout = setTimeout(fail, 5000);
      try { recorder.stop(); } catch { fail(); }
    },
    result
  };
}
