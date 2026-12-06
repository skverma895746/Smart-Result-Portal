/**
 * Default Portal Branding & Media Configuration
 * -----------------------------------------------------------
 * Change these defaults for any college, or customize them live
 * from Admin Dashboard -> Settings (saved in Firestore).
 */
export const DEFAULT_PORTAL_CONFIG = {
  portalTitle: 'CT-Result Portal',
  collegeName: 'Your College Name',
  collegeShortName: 'Campus Portal',
  tagline: 'Knowledge Builds Future',
  heroDescription:
    'Check your internal assessment marks, stay updated with your academic performance.',
  officialBadge: 'Official Result Portal',
  logoUrl: '',
  heroImageUrl: '',
  searchBannerTitle: 'Academic Evaluation System',
  searchBannerSubtitle: 'Official internal assessment verification portal.',
  footerText: '',
  primaryColor: '#4f46e5',
  secondaryColor: '#7c3aed',
  passThreshold: 33,
  defaultMaxMarks: 30,
  examTypes: 'CT-1, CT-2, CT-3, Re-Test',
  allowPrint: true,
};

export const THEME_PRESETS = [
  { id: 'indigo', name: 'Indigo Violet', primary: '#4f46e5', secondary: '#7c3aed' },
  { id: 'ocean', name: 'Ocean Blue', primary: '#2563eb', secondary: '#0891b2' },
  { id: 'emerald', name: 'Emerald Teal', primary: '#059669', secondary: '#0d9488' },
  { id: 'rose', name: 'Crimson Rose', primary: '#e11d48', secondary: '#db2777' },
  { id: 'amber', name: 'Amber Sunset', primary: '#d97706', secondary: '#ea580c' },
  { id: 'fuchsia', name: 'Royal Purple', primary: '#7c3aed', secondary: '#c026d3' },
];

export function sanitizeHexColor(val, fallback = '#4f46e5') {
  const clean = String(val ?? '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean : fallback;
}

export function getPortalExamList(cfg = DEFAULT_PORTAL_CONFIG) {
  const raw = String(cfg?.examTypes || 'CT-1, CT-2, CT-3, Re-Test');
  const parsed = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parsed.length > 0 ? Array.from(new Set(parsed)) : EXAMS;
}

export const ACADEMIC_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
export const EXAMS = ['CT-1', 'CT-2', 'CT-3', 'Re-Test'];
export const COMMON_BRANCHES = ['CSE', 'IT', 'ECE', 'EE', 'ME', 'CE', 'AIML', 'DS'];

export const YEAR_SEMESTER_MAP = {
  '1st Year': [1, 2],
  '2nd Year': [3, 4],
  '3rd Year': [5, 6],
  '4th Year': [7, 8],
};

/**
 * Returns the semesters belonging to a specific academic year, or all semesters if empty.
 */
export function getSemestersForYear(year) {
  const normalized = normalizeAcademicYear(year);
  return YEAR_SEMESTER_MAP[normalized] || SEMESTERS;
}

/**
 * Normalizes year input like "1", "1st", "1st year" -> "1st Year".
 */
export function normalizeAcademicYear(raw) {
  const clean = String(raw ?? '').trim().toLowerCase();
  if (!clean) return '';
  if (clean === '1' || clean.startsWith('1st') || clean === 'first' || clean === 'first year') {
    return '1st Year';
  }
  if (clean === '2' || clean.startsWith('2nd') || clean === 'second' || clean === 'second year') {
    return '2nd Year';
  }
  if (clean === '3' || clean.startsWith('3rd') || clean === 'third' || clean === 'third year') {
    return '3rd Year';
  }
  if (clean === '4' || clean.startsWith('4th') || clean === 'fourth' || clean === 'fourth year') {
    return '4th Year';
  }
  return String(raw ?? '').trim();
}

export function normalizeBranch(raw) {
  return String(raw ?? '').trim().toUpperCase();
}

export function normalizeSemester(raw) {
  const num = Number(String(raw ?? '').replace(/[^0-9]/g, ''));
  return Number.isFinite(num) && num >= 1 && num <= 10 ? num : 0;
}

/**
 * Builds a consistent uniqueness key for a student's exam result.
 */
export function buildResultKey({ rollNumber, examName, year, branch, semester }) {
  return [
    String(rollNumber ?? '').trim().toLowerCase(),
    String(examName ?? '').trim().toLowerCase(),
    normalizeAcademicYear(year).toLowerCase(),
    normalizeBranch(branch).toLowerCase(),
    String(normalizeSemester(semester)),
  ].join('__');
}

/**
 * Escapes HTML special characters to safely render dynamic values in templates.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Allows only safe image sources (relative paths, http/https URLs, or image data URIs).
 */
export function sanitizeImageUrl(url) {
  const trimmed = String(url ?? '').trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return '';
}

/**
 * Compresses and resizes an uploaded image file on a canvas so it fits cleanly
 * inside a Firestore document without requiring Firebase Storage.
 */
export function compressImageFile(file, { maxWidth = 800, maxHeight = 800, quality = 0.82 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, SVG).'));
      return;
    }

    if (file.type === 'image/svg+xml') {
      if (file.size > 150 * 1024) {
        reject(new Error('SVG file must be smaller than 150 KB.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read SVG file.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(outputType, quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Could not process the selected image.'));
      img.src = String(event.target.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}
