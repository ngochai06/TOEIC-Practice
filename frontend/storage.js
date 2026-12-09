import { changedRecord } from "./modules/common.js";

let databaseName = "toeic-practice-room";
const storeName = "attempts";
let opening;

export function setAttemptUser(user) {
  if (opening) opening.then(db => db.close()).catch(() => {});
  opening = null;
  databaseName = user ? `toeic-practice-room-${user}` : "toeic-practice-room";
}

function openDatabase() {
  if (!opening) {
    opening = new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(storeName, { keyPath: "id" });
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          opening = null;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error);
    }).catch(error => {
      opening = null;
      throw error;
    });
  }
  return opening;
}

export async function saveAttempt(attempt, notify = true) {
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error);
    transaction.objectStore(storeName).put(attempt);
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
