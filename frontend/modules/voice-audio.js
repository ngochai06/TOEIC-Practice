const sampleRate = 16000;
const pitchRate = 4000;
const frameTime = 0.03;

export async function decodeRecording(blob) {
  const context = new OfflineAudioContext(1, 1, sampleRate);
  const decoded = await context.decodeAudioData(await blob.arrayBuffer());
  if (decoded.numberOfChannels === 1) return decoded.getChannelData(0);
  const mono = new Float32Array(decoded.length);
  for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
    const samples = decoded.getChannelData(channel);
    for (let index = 0; index < mono.length; index++) mono[index] += samples[index] / decoded.numberOfChannels;
  }
  return mono;
}

export function recordingWav(samples) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  view.setUint32(0, 0x52494646); // RIFF
  view.setUint32(4, buffer.byteLength - 8, true);
  view.setUint32(8, 0x57415645); // WAVE
  view.setUint32(12, 0x666d7420); // fmt
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461); // data
  view.setUint32(40, samples.length * 2, true);
  for (let index = 0; index < samples.length; index++) {
    const sample = Math.max(-1, Math.min(1, samples[index]));
    view.setInt16(44 + 2 * index, sample * (sample < 0 ? 32768 : 32767), true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}

function percentile(values, proportion) {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.round((sorted.length - 1) * proportion)];
}

function pitchAt(samples, offset, frameSize, differences) {
  // YIN cumulative mean normalized difference. The first periodic dip reduces octave errors.
  let sum = 0;
  for (let lag = 1; lag < differences.length; lag++) {
    let distance = 0;
    for (let index = offset; index < offset + frameSize; index++) {
      const difference = samples[index] - samples[index + lag];
      distance += difference * difference;
    }
    sum += distance;
    differences[lag] = sum ? distance * lag / sum : 1;
  }
  const minimumLag = Math.ceil(pitchRate / 500);
  for (let lag = minimumLag; lag < differences.length - 1; lag++) {
    const center = differences[lag];
    const right = differences[lag + 1];
    const left = differences[lag - 1];
    if (center >= 0.18 || center > right || center > left) continue;
    const curvature = left - 2 * center + right;
    return pitchRate / (lag + (curvature ? (left - right) / (2 * curvature) : 0));
  }
  return null;
}

export function analyzeVoice(samples) {
  const stride = sampleRate / pitchRate;
  const reduced = new Float32Array(Math.floor(samples.length / stride));
  for (let index = 0; index < reduced.length; index++) {
    const start = index * stride;
    reduced[index] = (samples[start] + samples[start + 1] + samples[start + 2] + samples[start + 3]) / stride;
  }
  const frameSize = Math.round(pitchRate * 0.04);
  const differences = new Float32Array(Math.ceil(pitchRate / 65) + 1);
  const hop = Math.round(pitchRate * frameTime);
  const energies = [];
  for (let offset = 0; offset + frameSize + differences.length <= reduced.length; offset += hop) {
    let power = 0;
    let mean = 0;
    for (let index = offset; index < offset + frameSize; index++) {
      const sample = reduced[index];
      power += sample * sample;
      mean += sample;
    }
    energies.push(Math.sqrt(Math.max(0, power / frameSize - (mean / frameSize) ** 2)));
  }
  const gate = Math.max(0.004, (percentile(energies, 0.95) || 0) * 0.13);
  const pitch = energies.map((energy, index) => energy > gate ? pitchAt(reduced, index * hop, frameSize, differences) : null);
  const voiced = pitch.filter(Number.isFinite);
  if (voiced.length < 7) return null;

  const median = percentile(voiced, 0.5);
  const relativePitch = pitch.map(value => value === null ? null : 12 * Math.log2(value / median));
  const values = relativePitch.filter(Number.isFinite);
  const firstActive = energies.findIndex(energy => energy > gate);
  const lastActive = energies.findLastIndex(energy => energy > gate);
  const pauses = [];
  const pauseSegments = [];
  let pause = 0;
  for (let index = firstActive; index <= lastActive; index++) {
    if (energies[index] <= gate) pause++;
    else {
      if (pause * frameTime >= 0.35) {
        pauses.push(pause * frameTime);
        pauseSegments.push({ start: (index - pause) * frameTime, end: index * frameTime });
      }
      pause = 0;
    }
  }
  const end = relativePitch.findLastIndex(Number.isFinite);
  const tail = relativePitch.slice(Math.max(0, end - 19), end + 1);
  const split = Math.floor(tail.length / 2);
  const before = tail.slice(0, split).filter(Number.isFinite);
  const after = tail.slice(split).filter(Number.isFinite);
  const change = before.length >= 4 && after.length >= 4 && lastActive - end <= 10
    ? percentile(after, 0.5) - percentile(before, 0.5) : null;
  const duration = (lastActive - firstActive + 1) * frameTime;
  const silent = pauses.reduce((total, seconds) => total + seconds, 0);
  return {
    duration, silent, pauseRatio: silent / duration, longest: Math.max(0, ...pauses),
    contour: relativePitch.slice(firstActive, lastActive + 1),
    range: percentile(values, 0.9) - percentile(values, 0.1),
    ending: change === null ? null : change > 1.2 ? "rising" : change < -1.2 ? "falling" : "level",
    pauses,
    pauseSegments
  };
}
