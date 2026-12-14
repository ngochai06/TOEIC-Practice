import { initNavigation } from "./navigation.js";
import { replaceVocabulary } from "../data/vocabulary.js";
import { prompts } from "../prompts.js";
import { initAccountSync } from "./account-sync.js";
import { generationKey, learning, learningRequest, loadLearning } from "./learning-client.js";
import { initAccountMenu } from "./account.js";

initNavigation();
const home = document.getElementById("today-view");
const params = new URLSearchParams(location.search);

async function restoreAccount() {
  if (location.protocol === "file:") return;
  const link = document.getElementById("account-link");
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "button subtle";
  retry.textContent = "Thử lại";
  const guest = document.createElement("button");
  guest.type = "button";
  guest.className = "button subtle";
  guest.textContent = "Học ở chế độ khách";
  link.after(status, retry, guest);
  link.hidden = true;
  try {
    while (true) {
      guest.hidden = retry.hidden = true;
      status.textContent = "Đang kiểm tra tài khoản…";
      try {
        await loadLearning();
        return;
      } catch (error) {
        // Static builds can still be used as a guest without the learning API.
        if (error.status === 404 || error.status === 405) return;
      }
      status.textContent = "Đang chờ kết nối…";
      guest.hidden = retry.hidden = false;
      const useGuest = await new Promise(resolve => {
        function finish(asGuest) {
          clearTimeout(timer);
          window.removeEventListener("online", resume);
          guest.onclick = retry.onclick = null;
          resolve(asGuest);
        }
        const resume = () => finish(false);
        const timer = setTimeout(resume, 5000);
        window.addEventListener("online", resume);
        retry.onclick = resume;
        guest.onclick = () => finish(true);
      });
      if (useGuest) return;
    }
  } finally {
    status.remove();
    retry.remove();
    guest.remove();
    link.hidden = false;
  }
}

if (home && (params.has("prompt") || ["practice", "history"].includes(params.get("view")))) {
  location.replace("./practice.html" + location.search + location.hash);
} else {
  const catalog = !home && learningRequest("catalog", "GET", undefined, AbortSignal.timeout(4000)).then(async data => {
    const { miniTests } = await import("../data/mini-tests.js");
    replaceVocabulary(data.decks, data.words);
    for (const mode of ["speaking", "writing"]) prompts[mode].splice(0, prompts[mode].length, ...data.prompts[mode]);
    miniTests.splice(0, miniTests.length, ...data.miniTests);
  }).catch(() => {});

  await Promise.all([catalog, restoreAccount()]);
  initAccountMenu();
  if (learning.user) {
    const { id, generation = 0 } = learning.user;
    window.addEventListener("storage", event => {
      if (event.key === generationKey(id) && Number(event.newValue) > generation) location.reload();
    });
  }
  if (learning.cleanupPending) {
    const notice = document.createElement("small");
    notice.setAttribute("role", "status");
    notice.textContent = "Đóng các tab TOEIC khác rồi tải lại để dọn bản lưu cũ trên máy này.";
    document.querySelector(".account-navigation")?.append(notice);
  }
  if (home) await import("./today.js");
  await initAccountSync(learning.user);
  if (!home && document.getElementById("study-mobile-select")) await import("./study.js");
  else if (!home) await import("../app.js");
}
