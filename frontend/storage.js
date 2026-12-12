import { changedRecord } from "./modules/common.js";

let databaseName = "toeic-practice-room";
const storeName = "attempts";
let opening;

const attemptDatabase = user => user ? `toeic-practice-room-${user}` : "toeic-practice-room";

export function setAttemptUser(user) {
  const name = attemptDatabase(user);
  if (name === databaseName) return;
  if (opening) opening.then(db => db.close()).catch(() => {});
  opening = null;
  databaseName = name;
}

export function clearAttemptDatabase(user) {
  const name = attemptDatabase(user);
  if (name === databaseName) throw new Error("Kho đang sử dụng không thể bị xóa.");
  return new Promise(resolve => {
    const request = indexedDB.deleteDatabase(name);
    const timer = setTimeout(() => resolve(false), 2000);
    const finish = deleted => {
      clearTimeout(timer);
      resolve(deleted);
    };
    request.onsuccess = () => finish(true);
    request.onerror = () => finish(false);
  });
}

function openDatabase() {
  if (!opening) {
    const name = databaseName;
    const connection = new Promise((resolve, reject) => {
      // Open the installed version. Earlier and newer tabs can share this store.
      const request = indexedDB.open(name);
      let expired = false;
      const fail = error => {
        expired = true;
        clearTimeout(timer);
        reject(error);
      };
      const timer = setTimeout(() => fail(new DOMException("IndexedDB open timed out", "TimeoutError")), 5000);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(storeName)) {
          request.result.createObjectStore(storeName, { keyPath: "id" });
        }
      };
      request.onblocked = () => fail(new DOMException("IndexedDB is blocked by another tab", "InvalidStateError"));
      request.onsuccess = () => {
        clearTimeout(timer);
        const db = request.result;
        if (expired) { db.close(); return; }
        const forget = () => {
          if (opening === connection) opening = null;
        };
        db.onclose = forget;
        db.onversionchange = () => { db.close(); forget(); };
        resolve(db);
      };
      request.onerror = () => fail(request.error);
    }).catch(error => {
      if (opening === connection) opening = null;
      throw error;
    });
    opening = connection;
  }
  return opening;
}

export async function deleteRecordings(id) {
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
    const store = transaction.objectStore(storeName);
    const request = id ? store.get(id) : store.openCursor();
    request.onsuccess = () => {
      const cursor = id ? null : request.result;
      const attempt = id ? request.result : cursor?.value;
      if (attempt?.mode === "speaking" && (attempt.audio || !id && attempt.retryOriginal?.audio)) {
        delete attempt.audio;
        attempt.audioDeleted = true;
        if (!id && attempt.retryOriginal) delete attempt.retryOriginal.audio;
        store.put(attempt);
      }
      cursor?.continue();
    };
  });
}

export async function saveAttempt(attempt, notify = true) {
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
    const store = transaction.objectStore(storeName);
    if (attempt.mode !== "speaking") {
      store.put(attempt);
      return;
    }
    const existing = store.get(attempt.id);
    existing.onsuccess = () => {
      if (existing.result?.audioDeleted) {
        const { audio, ...metadata } = attempt;
        if (metadata.retryOriginal && !existing.result.retryOriginal?.audio) {
          const { audio: originalAudio, ...original } = metadata.retryOriginal;
          metadata.retryOriginal = original;
        }
        store.put({ ...metadata, audioDeleted: true });
      } else store.put(attempt);
    };
  });
  if (notify && attempt.mode === "writing") changedRecord("attempt", attempt.id, attempt);
}

export async function readAttempts() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName).objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result.sort((a, b) => b.savedAt - a.savedAt));
    request.onerror = () => reject(request.error);
  });
}
