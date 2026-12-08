const soloKeys = new Set(["Control", "Alt"]);
const nativeEnter = "input, textarea, select, button, a[href], summary, [contenteditable]:not([contenteditable='false'])";

export function clickShortcut(id) {
  const control = document.getElementById(id);
  if (!control || control.disabled || !control.getClientRects().length) return false;
  control.click();
  return true;
}

export function initShortcuts(currentSection, actions) {
  let pending;

  function run(section, key, event) {
    if (actions[section]?.[key]?.()) event.preventDefault();
  }

  window.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.isComposing || event.repeat) return;
    const section = currentSection();
    const key = event.key;
    if (soloKeys.has(key) && !event.shiftKey && !event.metaKey && !event.getModifierState("AltGraph") &&
      !(key === "Alt" && event.ctrlKey) && !(key === "Control" && event.altKey)) {
      pending = { key, section };
      return;
    }
    // Any second key cancels a pending solo modifier, leaving browser and editing shortcuts intact.
    pending = undefined;
    if (key !== "Enter" || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    const control = event.target.closest?.(nativeEnter);
    if (control && !(section === "vocab" && control.id === "reveal")) return;
    run(section, key, event);
  });

  window.addEventListener("keyup", event => {
    if (pending?.key !== event.key) return;
    const { section, key } = pending;
    pending = undefined;
    if (section === currentSection() && !event.defaultPrevented && !event.isComposing) run(section, key, event);
  });

  window.addEventListener("blur", () => { pending = undefined; });
}
