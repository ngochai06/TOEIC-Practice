import { initCards } from "./cards.js";
import { initRoadmap } from "./roadmap.js";
import { initTutor } from "./tutor.js";
const sections = ["vocab","plan","tutor"];
function show() {
  const tab = sections.includes(location.hash.slice(1)) ? location.hash.slice(1) : "vocab";
  for (const id of sections) {
    document.getElementById(id).hidden = id !== tab;
    const link = document.querySelector('nav a[href="#' + id + '"]');
    if (id === tab) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  }
}
initCards();
initRoadmap();
initTutor();
show();
window.addEventListener("hashchange", show);
