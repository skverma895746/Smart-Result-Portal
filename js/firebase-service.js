import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';
import {
  buildResultKey,
  DEFAULT_PORTAL_CONFIG,
  normalizeAcademicYear,
  normalizeBranch,
  normalizeSemester,
  sanitizeHexColor,
  sanitizeImageUrl,
} from './portal-config.js';

const FIREBASE_VERSION = '10.14.1';

// Local preview storage keys (used only before firebaseConfig is provided)
const LS_KEYS = {
  ADMIN: 'ct_demo_admin',
  SESSION: 'ct_demo_session',
  RESULTS: 'ct_demo_results',
  CONFIG: 'ct_demo_portal_config',
};

let fb = null; // { app, auth, db, authMod, fsMod }
let currentAdmin = null;
let cachedPortalConfig = { ...DEFAULT_PORTAL_CONFIG };
let authInitialized = false;

const authListeners = new Set();
const configListeners = new Set();

function notifyAuthListeners() {
  authListeners.forEach((cb) => cb(currentAdmin));
}

function notifyConfigListeners() {
  configListeners.forEach((cb) => cb(cachedPortalConfig));
}

function normalizeEmailFromIdentifier(identifier) {
  const clean = String(identifier ?? '').trim();
  if (!clean) throw new Error('Username or email is required.');
  if (clean.includes('@')) return clean.toLowerCase();
  const safeUser = clean.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (!safeUser) throw new Error('Please enter a valid username or email.');
  return `${safeUser}@ctportal.local`;
}

function extractDisplayUsername(identifier, fallbackEmail = '') {
  const clean = String(identifier ?? '').trim();
  if (clean && !clean.includes('@')) return clean;
  const source = clean || fallbackEmail;
  return source.split('@')[0] || 'Administrator';
}

export function calculateTotals(subjects = []) {
  let totalMarks = 0;
  let outOf = 0;
  subjects.forEach((sub) => {
    totalMarks += Number(sub.marksObtained || 0);
    outOf += Number(sub.maxMarks || 30);
  });
  return { totalMarks, outOf };
}

function normalizeResultPayload(payload) {
  const rollNumber = String(payload.rollNumber ?? '').trim();
  const studentName = String(payload.studentName ?? '').trim();
  const examName = String(payload.examName ?? '').trim();
  const year = normalizeAcademicYear(payload.year);
  const branch = normalizeBranch(payload.branch);
  const semester = normalizeSemester(payload.semester);

  if (!rollNumber || !studentName || !examName || !year || !branch || !semester) {
    throw new Error('Student Name, Roll Number, Exam, Year, Branch, and Semester are required.');
  }

  const subjects = (payload.subjects || []).map((sub) => ({
    subjectCode: String(sub.subjectCode ?? '').trim(),
    subjectName: String(sub.subjectName ?? '').trim(),
    marksObtained: Number(sub.marksObtained),
    maxMarks: Number(sub.maxMarks || 30),
  }));

  if (subjects.length === 0) {
    throw new Error('At least one subject is required.');
  }

  const { totalMarks, outOf } = calculateTotals(subjects);
  const resultKey = buildResultKey({ rollNumber, examName, year, branch, semester });

  return {
    rollNumber,
    rollNumberLower: rollNumber.toLowerCase(),
    studentName,
    examName,
    year,
    branch,
    semester,
    subjects,
    totalMarks,
    outOf,
    resultKey,
  };
}

function normalizePortalConfig(raw = {}) {
  const merged = { ...DEFAULT_PORTAL_CONFIG, ...raw };
  merged.logoUrl = sanitizeImageUrl(merged.logoUrl);
  merged.heroImageUrl = sanitizeImageUrl(merged.heroImageUrl);
  merged.primaryColor = sanitizeHexColor(merged.primaryColor, DEFAULT_PORTAL_CONFIG.primaryColor);
  merged.secondaryColor = sanitizeHexColor(merged.secondaryColor, DEFAULT_PORTAL_CONFIG.secondaryColor);
  merged.passThreshold = Math.min(100, Math.max(1, Number(merged.passThreshold ?? 33) || 33));
  merged.defaultMaxMarks = Math.max(1, Number(merged.defaultMaxMarks ?? 30) || 30);
  merged.examTypes = String(merged.examTypes || DEFAULT_PORTAL_CONFIG.examTypes).trim() || DEFAULT_PORTAL_CONFIG.examTypes;
  merged.allowPrint = merged.allowPrint !== false;
  return merged;
}

function mapFirebaseAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid Username/Email or Password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Admin already exists!';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email or username.';
  }
  if (code === 'permission-denied') {
    return 'Firestore permission denied. Check your Firestore security rules.';
  }
  return err?.message || 'An unexpected error occurred.';
}

async function ensureFirebase() {
  if (fb) return fb;
  const baseUrl = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
  const [appMod, authMod, fsMod] = await Promise.all([
    import(`${baseUrl}/firebase-app.js`),
    import(`${baseUrl}/firebase-auth.js`),
    import(`${baseUrl}/firebase-firestore.js`),
  ]);

  const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
  const auth = authMod.getAuth(app);
  const db = fsMod.getFirestore(app);
  fb = { app, auth, db, authMod, fsMod };
  return fb;
}

// ================= INITIALIZATION =================

export async function initPortalService() {
  if (!isFirebaseConfigured()) {
    try {
      const savedConfig = JSON.parse(localStorage.getItem(LS_KEYS.CONFIG) || 'null');
      cachedPortalConfig = normalizePortalConfig(savedConfig || {});
    } catch {
      cachedPortalConfig = { ...DEFAULT_PORTAL_CONFIG };
    }

    try {
      const session = JSON.parse(localStorage.getItem(LS_KEYS.SESSION) || 'null');
      currentAdmin = session || null;
    } catch {
      currentAdmin = null;
    }

    authInitialized = true;
    notifyConfigListeners();
    notifyAuthListeners();
    return;
  }

  const { auth, db, authMod, fsMod } = await ensureFirebase();

  try {
    const snap = await fsMod.getDoc(fsMod.doc(db, 'settings', 'portalConfig'));
    if (snap.exists()) {
      cachedPortalConfig = normalizePortalConfig(snap.data());
    }
  } catch (err) {
    console.warn('Could not load portal config from Firestore yet:', err.message);
  }
  notifyConfigListeners();

  await new Promise((resolve) => {
    let first = true;
    authMod.onAuthStateChanged(auth, async (user) => {
      if (user) {
        let username = extractDisplayUsername('', user.email || '');
        try {
          const adminSnap = await fsMod.getDoc(fsMod.doc(db, 'admins', user.uid));
          if (adminSnap.exists() && adminSnap.data().username) {
            username = adminSnap.data().username;
          }
        } catch {
          // Fallback to email prefix
        }
        currentAdmin = { uid: user.uid, email: user.email, username };
      } else {
        currentAdmin = null;
      }

      authInitialized = true;
      notifyAuthListeners();
      if (first) {
        first = false;
        resolve();
      }
    });
  });
}

export function isAuthReady() {
  return authInitialized;
}

export function getCurrentAdmin() {
  return currentAdmin;
}

export function isAdminAuthenticated() {
  return Boolean(currentAdmin);
}

export function subscribeAuth(cb) {
  authListeners.add(cb);
  return () => authListeners.delete(cb);
}

export function getPortalConfig() {
  return cachedPortalConfig;
}

export function subscribePortalConfig(cb) {
  configListeners.add(cb);
  return () => configListeners.delete(cb);
}

// ================= AUTH LOGIC =================

export async function registerAdmin({ identifier, password }) {
  const email = normalizeEmailFromIdentifier(identifier);
  const username = extractDisplayUsername(identifier, email);

  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  if (!isFirebaseConfigured()) {
    const existing = localStorage.getItem(LS_KEYS.ADMIN);
    if (existing) {
      throw new Error('Registration blocked! System already has an Admin. Only 1 Admin is allowed.');
    }
    const adminRecord = { uid: 'demo-admin', username, email, password };
    localStorage.setItem(LS_KEYS.ADMIN, JSON.stringify(adminRecord));
    return { username, email };
  }

  const { auth, db, authMod, fsMod } = await ensureFirebase();

  try {
    const metaRef = fsMod.doc(db, 'meta', 'admin');
    const metaSnap = await fsMod.getDoc(metaRef);
    if (metaSnap.exists()) {
      throw new Error('Registration blocked! System already has an Admin. Only 1 Admin is allowed.');
    }

    const cred = await authMod.createUserWithEmailAndPassword(auth, email, password);

    const batch = fsMod.writeBatch(db);
    batch.set(fsMod.doc(db, 'admins', cred.user.uid), {
      username,
      email,
      role: 'admin',
      createdAt: fsMod.serverTimestamp(),
    });
    batch.set(metaRef, {
      exists: true,
      adminUid: cred.user.uid,
      createdAt: fsMod.serverTimestamp(),
    });
    await batch.commit();

    await authMod.signOut(auth);
    return { username, email };
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function loginAdmin({ identifier, password }) {
  const email = normalizeEmailFromIdentifier(identifier);

  if (!isFirebaseConfigured()) {
    const raw = localStorage.getItem(LS_KEYS.ADMIN);
    if (!raw) {
      throw new Error('No admin registered yet. Please create an admin account first.');
    }
    const stored = JSON.parse(raw);
    const matchesIdentifier =
      stored.email.toLowerCase() === email ||
      stored.username.toLowerCase() === String(identifier).trim().toLowerCase();

    if (!matchesIdentifier || stored.password !== password) {
      throw new Error('Invalid Username/Email or Password.');
    }

    currentAdmin = { uid: stored.uid, email: stored.email, username: stored.username };
    localStorage.setItem(LS_KEYS.SESSION, JSON.stringify(currentAdmin));
    notifyAuthListeners();
    return currentAdmin;
  }

  const { auth, db, authMod, fsMod } = await ensureFirebase();

  try {
    const cred = await authMod.signInWithEmailAndPassword(auth, email, password);
    let username = extractDisplayUsername(identifier, cred.user.email || '');
    try {
      const adminSnap = await fsMod.getDoc(fsMod.doc(db, 'admins', cred.user.uid));
      if (adminSnap.exists() && adminSnap.data().username) {
        username = adminSnap.data().username;
      }
    } catch {
      // ignore
    }
    currentAdmin = { uid: cred.user.uid, email: cred.user.email, username };
    notifyAuthListeners();
    return currentAdmin;
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function logoutAdmin() {
  if (!isFirebaseConfigured()) {
    currentAdmin = null;
    localStorage.removeItem(LS_KEYS.SESSION);
    notifyAuthListeners();
    return;
  }

  const { auth, authMod } = await ensureFirebase();
  await authMod.signOut(auth);
  currentAdmin = null;
  notifyAuthListeners();
}

/**
 * Forgot Password: Sends Firebase password reset email, or resets demo password in Local Preview Mode.
 */
export async function sendAdminPasswordReset({ identifier, newDemoPassword = '' }) {
  const email = normalizeEmailFromIdentifier(identifier);

  if (!isFirebaseConfigured()) {
    const raw = localStorage.getItem(LS_KEYS.ADMIN);
    if (!raw) {
      throw new Error('No admin account registered yet.');
    }
    const stored = JSON.parse(raw);
    const matches =
      stored.email.toLowerCase() === email ||
      stored.username.toLowerCase() === String(identifier).trim().toLowerCase();
    if (!matches) {
      throw new Error('No matching admin found for that username or email.');
    }
    if (!newDemoPassword || newDemoPassword.length < 6) {
      throw new Error('Please enter a new password of at least 6 characters.');
    }
    stored.password = newDemoPassword;
    localStorage.setItem(LS_KEYS.ADMIN, JSON.stringify(stored));
    return { mode: 'demo', message: 'Demo admin password reset successfully! You can sign in now.' };
  }

  const { auth, authMod } = await ensureFirebase();
  try {
    await authMod.sendPasswordResetEmail(auth, email);
    return { mode: 'firebase', message: `Password reset link sent to ${email}. Check your inbox.` };
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

/**
 * Change Password for currently signed-in admin.
 */
export async function changeAdminPassword({ currentPassword, newPassword }) {
  if (!currentPassword) {
    throw new Error('Current password is required.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }

  if (!isFirebaseConfigured()) {
    const raw = localStorage.getItem(LS_KEYS.ADMIN);
    if (!raw) throw new Error('Admin account not found.');
    const stored = JSON.parse(raw);
    if (stored.password !== currentPassword) {
      throw new Error('Current password is incorrect.');
    }
    stored.password = newPassword;
    localStorage.setItem(LS_KEYS.ADMIN, JSON.stringify(stored));
    return;
  }

  const { auth, authMod } = await ensureFirebase();
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('No authenticated admin session found.');
  }

  try {
    const credential = authMod.EmailAuthProvider.credential(user.email, currentPassword);
    await authMod.reauthenticateWithCredential(user, credential);
    await authMod.updatePassword(user, newPassword);
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

// ================= RESULTS LOGIC =================

function readLocalResults() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEYS.RESULTS) || '[]');
  } catch {
    return [];
  }
}

function writeLocalResults(list) {
  localStorage.setItem(LS_KEYS.RESULTS, JSON.stringify(list));
}

function matchesStudentCriteria(doc, { rollNumber, examName, year, branch, semester }) {
  const docRoll = String(doc.rollNumber ?? '').trim().toLowerCase();
  const docYear = normalizeAcademicYear(doc.year).toLowerCase();
  const docBranch = normalizeBranch(doc.branch).toLowerCase();

  if (docRoll !== String(rollNumber ?? '').trim().toLowerCase()) return false;
  if (docYear !== normalizeAcademicYear(year).toLowerCase()) return false;
  if (docBranch !== normalizeBranch(branch).toLowerCase()) return false;

  if (examName) {
    const docExam = String(doc.examName ?? '').trim().toLowerCase();
    if (docExam !== String(examName).trim().toLowerCase()) return false;
  }

  if (semester) {
    const docSem = normalizeSemester(doc.semester);
    if (docSem !== normalizeSemester(semester)) return false;
  }

  return true;
}

/**
 * Searches student results matching Year + Branch + Roll Number, with optional Semester and Exam filters.
 * Returns an array of matching results sorted by Semester then Exam.
 */
export async function searchStudentResults({ rollNumber, examName = '', year, branch, semester = '' }) {
  const cleanRoll = String(rollNumber ?? '').trim();
  const cleanExam = String(examName ?? '').trim();
  const cleanYear = normalizeAcademicYear(year);
  const cleanBranch = normalizeBranch(branch);
  const cleanSem = semester ? normalizeSemester(semester) : 0;

  if (!cleanYear || !cleanBranch || !cleanRoll) {
    throw new Error('Year, Branch, and Roll Number are required.');
  }

  const criteria = {
    rollNumber: cleanRoll,
    examName: cleanExam,
    year: cleanYear,
    branch: cleanBranch,
    semester: cleanSem,
  };

  let docs = [];
  if (!isFirebaseConfigured()) {
    docs = readLocalResults();
  } else {
    const { db, fsMod } = await ensureFirebase();
    const qLower = fsMod.query(
      fsMod.collection(db, 'results'),
      fsMod.where('rollNumberLower', '==', cleanRoll.toLowerCase())
    );
    const snapLower = await fsMod.getDocs(qLower);
    docs = snapLower.docs.map((d) => ({ _id: d.id, ...d.data() }));

    if (docs.length === 0) {
      const qExact = fsMod.query(
        fsMod.collection(db, 'results'),
        fsMod.where('rollNumber', '==', cleanRoll)
      );
      const snapExact = await fsMod.getDocs(qExact);
      docs = snapExact.docs.map((d) => ({ _id: d.id, ...d.data() }));
    }
  }

  const matches = docs
    .filter((r) => matchesStudentCriteria(r, criteria))
    .sort((a, b) => {
      const semDiff = Number(a.semester || 0) - Number(b.semester || 0);
      if (semDiff !== 0) return semDiff;
      return String(a.examName || '').localeCompare(String(b.examName || ''));
    });

  if (matches.length === 0) {
    throw new Error('No matching result found for the selected Year, Branch, and Roll Number.');
  }
  return matches;
}

// Backwards-compatible single-result wrapper
export async function searchStudentResult(params) {
  const matches = await searchStudentResults(params);
  return matches[0];
}

export async function getAllResults() {
  if (!isFirebaseConfigured()) {
    return readLocalResults().sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  }

  const { db, fsMod } = await ensureFirebase();
  const q = fsMod.query(fsMod.collection(db, 'results'), fsMod.orderBy('createdAtMs', 'desc'));
  const snap = await fsMod.getDocs(q);
  return snap.docs.map((d) => ({ _id: d.id, ...d.data() }));
}

export async function createResult(payload) {
  const normalized = normalizeResultPayload(payload);
  const record = { ...normalized, createdAtMs: Date.now() };

  if (!isFirebaseConfigured()) {
    const list = readLocalResults();
    const duplicate = list.some((r) => buildResultKey(r) === record.resultKey);
    if (duplicate) {
      throw new Error('Is Roll Number, Exam, Year, Branch aur Semester ka result pehle se added hai.');
    }
    const created = { _id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, ...record };
    list.unshift(created);
    writeLocalResults(list);
    return created;
  }

  const { db, fsMod } = await ensureFirebase();
  const q = fsMod.query(
    fsMod.collection(db, 'results'),
    fsMod.where('resultKey', '==', record.resultKey)
  );
  const existingSnap = await fsMod.getDocs(q);
  if (!existingSnap.empty) {
    throw new Error('Is Roll Number, Exam, Year, Branch aur Semester ka result pehle se added hai.');
  }

  const docRef = await fsMod.addDoc(fsMod.collection(db, 'results'), {
    ...record,
    createdAt: fsMod.serverTimestamp(),
  });
  return { _id: docRef.id, ...record };
}

export async function updateResult(id, payload) {
  const updates = normalizeResultPayload(payload);

  if (!isFirebaseConfigured()) {
    const list = readLocalResults();
    const duplicate = list.some((r) => r._id !== id && buildResultKey(r) === updates.resultKey);
    if (duplicate) {
      throw new Error('Is Roll Number, Exam, Year, Branch aur Semester ka result pehle se added hai.');
    }
    const idx = list.findIndex((r) => r._id === id);
    if (idx === -1) throw new Error('Result nahi mila!');
    list[idx] = { ...list[idx], ...updates };
    writeLocalResults(list);
    return list[idx];
  }

  const { db, fsMod } = await ensureFirebase();
  const q = fsMod.query(
    fsMod.collection(db, 'results'),
    fsMod.where('resultKey', '==', updates.resultKey)
  );
  const existingSnap = await fsMod.getDocs(q);
  const duplicate = existingSnap.docs.some((d) => d.id !== id);
  if (duplicate) {
    throw new Error('Is Roll Number, Exam, Year, Branch aur Semester ka result pehle se added hai.');
  }

  const ref = fsMod.doc(db, 'results', id);
  await fsMod.updateDoc(ref, {
    ...updates,
    updatedAt: fsMod.serverTimestamp(),
  });
  return { _id: id, ...updates };
}

/**
 * Bulk imports parsed Excel records into Firestore or localStorage.
 * mode: 'skip' (ignore existing records) | 'overwrite' (update existing records)
 */
export async function bulkImportResults(records, { mode = 'skip' } = {}) {
  const summary = { inserted: 0, updated: 0, skipped: 0, errors: [] };
  if (!Array.isArray(records) || records.length === 0) return summary;

  const normalizedRecords = [];
  records.forEach((raw, idx) => {
    try {
      normalizedRecords.push(normalizeResultPayload(raw));
    } catch (err) {
      summary.errors.push(`Row ${idx + 1}: ${err.message}`);
    }
  });

  if (!isFirebaseConfigured()) {
    const list = readLocalResults();
    const keyToIndex = new Map();
    list.forEach((item, index) => {
      keyToIndex.set(buildResultKey(item), index);
    });

    normalizedRecords.forEach((rec, i) => {
      const existingIdx = keyToIndex.get(rec.resultKey);
      if (existingIdx !== undefined) {
        if (mode === 'overwrite') {
          list[existingIdx] = { ...list[existingIdx], ...rec };
          summary.updated += 1;
        } else {
          summary.skipped += 1;
        }
      } else {
        const created = {
          _id: `local_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          ...rec,
          createdAtMs: Date.now() + i,
        };
        list.unshift(created);
        keyToIndex.set(rec.resultKey, 0);
        summary.inserted += 1;
      }
    });

    writeLocalResults(list);
    return summary;
  }

  const { db, fsMod } = await ensureFirebase();
  const existingSnap = await fsMod.getDocs(fsMod.collection(db, 'results'));
  const existingMap = new Map();
  existingSnap.docs.forEach((d) => {
    const data = d.data();
    const key = data.resultKey || buildResultKey(data);
    existingMap.set(key, d.ref);
  });

  const ops = [];
  normalizedRecords.forEach((rec, i) => {
    const existingRef = existingMap.get(rec.resultKey);
    if (existingRef) {
      if (mode === 'overwrite') {
        ops.push({
          type: 'update',
          ref: existingRef,
          data: { ...rec, updatedAt: fsMod.serverTimestamp() },
        });
        summary.updated += 1;
      } else {
        summary.skipped += 1;
      }
    } else {
      const newRef = fsMod.doc(fsMod.collection(db, 'results'));
      ops.push({
        type: 'set',
        ref: newRef,
        data: { ...rec, createdAtMs: Date.now() + i, createdAt: fsMod.serverTimestamp() },
      });
      existingMap.set(rec.resultKey, newRef);
      summary.inserted += 1;
    }
  });

  for (let i = 0; i < ops.length; i += 450) {
    const batch = fsMod.writeBatch(db);
    ops.slice(i, i + 450).forEach((op) => {
      if (op.type === 'update') {
        batch.update(op.ref, op.data);
      } else {
        batch.set(op.ref, op.data);
      }
    });
    await batch.commit();
  }

  return summary;
}

export async function deleteResult(id) {
  if (!isFirebaseConfigured()) {
    const list = readLocalResults().filter((r) => r._id !== id);
    writeLocalResults(list);
    return;
  }

  const { db, fsMod } = await ensureFirebase();
  await fsMod.deleteDoc(fsMod.doc(db, 'results', id));
}

export async function deleteAllResults() {
  if (!isFirebaseConfigured()) {
    writeLocalResults([]);
    return;
  }

  const { db, fsMod } = await ensureFirebase();
  const snap = await fsMod.getDocs(fsMod.collection(db, 'results'));
  const docs = snap.docs;

  for (let i = 0; i < docs.length; i += 450) {
    const batch = fsMod.writeBatch(db);
    docs.slice(i, i + 450).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

// ================= DYNAMIC PORTAL BRANDING SETTINGS =================

export async function savePortalConfig(partialConfig) {
  const next = normalizePortalConfig({ ...cachedPortalConfig, ...partialConfig });

  if (!isFirebaseConfigured()) {
    localStorage.setItem(LS_KEYS.CONFIG, JSON.stringify(next));
    cachedPortalConfig = next;
    notifyConfigListeners();
    return next;
  }

  const { db, fsMod } = await ensureFirebase();
  await fsMod.setDoc(fsMod.doc(db, 'settings', 'portalConfig'), {
    ...next,
    updatedAt: fsMod.serverTimestamp(),
  });
  cachedPortalConfig = next;
  notifyConfigListeners();
  return next;
}

export async function resetPortalConfig() {
  return savePortalConfig({ ...DEFAULT_PORTAL_CONFIG });
}
