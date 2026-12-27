/* NavoPrep accounts: Firebase Auth (email + password, Google) and
   Firestore sync of test results. Loaded as a module on every page. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, signInWithRedirect, GoogleAuthProvider, sendPasswordResetEmail, updateProfile, signOut,
  setPersistence, browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, addDoc, collection, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyATACDvudeuBRO3ua48EbH9qSNBf4bCoLA",
  authDomain: "navoprep-e611b.firebaseapp.com",
  projectId: "navoprep-e611b",
  storageBucket: "navoprep-e611b.firebasestorage.app",
  messagingSenderId: "704548110050",
  appId: "1:704548110050:web:ccc2650938d2e8454da8bb"
});
const auth = getAuth(app);
const db = getFirestore(app);
setPersistence(auth, browserLocalPersistence).catch(() => {});

const RES = "navoprep:results", HIST = "navoprep:history";
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const write = (k, v) => { try { window.__navoRawSet ? window.__navoRawSet(k, JSON.stringify(v)) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

function mergeResults(a, b) {
  const out = Object.assign({}, a);
  for (const id in b) {
    const x = out[id], y = b[id];
    if (!x) { out[id] = y; continue; }
    const newer = (y.date || "") > (x.date || "") ? y : x;
    out[id] = Object.assign({}, newer, {
      best: Math.max(x.best || 0, y.best || 0),
      tries: Math.max(x.tries || 0, y.tries || 0)
    });
  }
  return out;
}
function mergeHistory(a, b) {
  const seen = {}, out = [];
  a.concat(b).forEach(h => { const k = h.id + "|" + h.t; if (!seen[k]) { seen[k] = 1; out.push(h); } });
  out.sort((p, q) => q.t - p.t);
  return out.slice(0, 300);
}

let current = null, pushTimer = null;
async function pull(user) {
  const ref = doc(db, "users", user.uid);
  let remote = {};
  try { const s = await getDoc(ref); if (s.exists()) remote = s.data(); } catch (e) { console.warn("[NavoPrep] sync read", e.code || e); }
  const results = mergeResults(read(RES, {}), remote.results || {});
  const history = mergeHistory(read(HIST, []), remote.history || []);
  write(RES, results); write(HIST, history);
  await push(user);
  window.dispatchEvent(new CustomEvent("navo-sync"));
}
async function push(user) {
  user = user || current;
  if (!user) return;
  try {
    await setDoc(doc(db, "users", user.uid), {
      name: user.displayName || "", email: user.email || "",
      results: read(RES, {}), history: read(HIST, []), updated: serverTimestamp()
    }, { merge: true });
  } catch (e) { console.warn("[NavoPrep] sync write", e.code || e); }
}
window.addEventListener("navo-result", () => { clearTimeout(pushTimer); pushTimer = setTimeout(() => push(), 800); });

const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: "select_account" });

const NavoAuth = window.NavoAuth = window.NavoAuth || {};
Object.assign(NavoAuth, {
  ready: true,
  async signUp(name, email, password) {
    const c = await createUserWithEmailAndPassword(auth, email, password);
    if (name) { await updateProfile(c.user, { displayName: name }); }
    emit(auth.currentUser);
    return c.user;
  },
  signIn: (email, password) => signInWithEmailAndPassword(auth, email, password).then(c => c.user),
  async google() {
    try { return (await signInWithPopup(auth, google)).user; }
    catch (e) {
      if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") return signInWithRedirect(auth, google);
      throw e;
    }
  },
  reset: email => sendPasswordResetEmail(auth, email),
  signOut: () => signOut(auth).then(() => {
    try { localStorage.removeItem(RES); localStorage.removeItem(HIST); localStorage.removeItem("navoprep:qb"); } catch (e) {} if (/\/tests\//.test(location.pathname)) location.href = "/account.html"; }),
  sync: () => push(),
  /* certificates: public, read-only once issued */
  async issueCert(data) {
    const u = auth.currentUser;
    if (!u) throw Object.assign(new Error("not signed in"), { code: "auth/no-user" });
    const ref = await addDoc(collection(db, "certs"), Object.assign({}, data, { uid: u.uid, created: serverTimestamp() }));
    return ref.id;
  },
  async getCert(id) {
    const s = await getDoc(doc(db, "certs", id));
    return s.exists() ? s.data() : null;
  }
});

function emit(user) {
  NavoAuth.user = user || null;
  window.dispatchEvent(new CustomEvent("navo-auth", { detail: NavoAuth.user }));
}
onAuthStateChanged(auth, user => {
  current = user;
  emit(user);
  if (user) pull(user);
});
