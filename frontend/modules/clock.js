export function remainingSeconds(deadline, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function formatClock(seconds) {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  return minutes + ":" + String(seconds % 60).padStart(2, "0");
}
