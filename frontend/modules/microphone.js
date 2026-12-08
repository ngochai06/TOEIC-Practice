export const microphoneAvailable = () => Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

export function releaseMicrophone(stream) {
  stream?.getTracks().forEach(track => track.stop());
}

export function captureAudio(stream) {
  const recorder = new MediaRecorder(stream);
  const chunks = [];
  recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
  const result = new Promise((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type }));
    recorder.onerror = () => reject(new Error("Bản ghi bị gián đoạn."));
  });
  recorder.start();
  return {
    get recording() { return recorder.state === "recording"; },
    stop() { if (recorder.state === "recording") recorder.stop(); },
    result
  };
}
