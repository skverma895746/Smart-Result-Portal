import { calculateTotals } from './firebase-service.js';
import {
  buildResultKey,
  normalizeAcademicYear,
  normalizeBranch,
  normalizeSemester,
} from './portal-config.js';

function cleanKey(k) {
  return String(k ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function normalizeRowKeys(row) {
  const out = {};
  Object.keys(row || {}).forEach((k) => {
    out[cleanKey(k)] = row[k];
  });
  return out;
}

function pickField(normRow, candidates) {
  for (const c of candidates) {
    const val = normRow[c];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
}

/**
 * Pure JS CSV parser fallback (used if SheetJS CDN is unavailable offline).
 */
export function parseCsvText(csvText) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => String(h).trim());
  return rows
    .slice(1)
    .filter((r) => r.some((v) => String(v).trim() !== ''))
    .map((r) => {
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = r[idx] ?? '';
      });
      return obj;
    });
}

function parseSubjectsFromRow(normRow) {
  const subjects = [];

  // Format A: Numbered columns (Subject1 Code, Subject1 Name, Subject1 Marks, Subject1 Max, ...)
  for (let i = 1; i <= 15; i++) {
    const code = pickField(normRow, [`subject${i}code`, `sub${i}code`, `code${i}`]);
    const name = pickField(normRow, [`subject${i}name`, `sub${i}name`, `subject${i}`]);
    const marksRaw = pickField(normRow, [
      `subject${i}marks`,
      `subject${i}marksobtained`,
      `sub${i}marks`,
      `marks${i}`,
    ]);
    const maxRaw = pickField(normRow, [`subject${i}max`, `subject${i}maxmarks`, `sub${i}max`, `max${i}`]);

    if (code || name || marksRaw !== '') {
      const marks = Number(marksRaw);
      const maxMarks = Number(maxRaw || 30);
      if (!code || !name || Number.isNaN(marks) || Number.isNaN(maxMarks)) {
        return { error: `Subject ${i} has incomplete or invalid marks/code/name.` };
      }
      subjects.push({
        subjectCode: code,
        subjectName: name,
        marksObtained: marks,
        maxMarks,
      });
    }
  }

  if (subjects.length > 0) return { subjects };

  // Format B: Compact "Subjects" column like "CS301:DSA:25:30; CS302:DBMS:27:30"
  const compact = pickField(normRow, ['subjects', 'subjectlist']);
  if (compact) {
    const parts = compact.split(';').map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      const [code, name, marksStr, maxStr] = part.split(':').map((s) => (s ?? '').trim());
      const marks = Number(marksStr);
      const maxMarks = Number(maxStr || 30);
      if (!code || !name || Number.isNaN(marks) || Number.isNaN(maxMarks)) {
        return { error: `Invalid compact subject entry "${part}". Expected Code:Name:Marks:Max.` };
      }
      subjects.push({ subjectCode: code, subjectName: name, marksObtained: marks, maxMarks });
    }
    if (subjects.length > 0) return { subjects };
  }

  // Format C: Single-subject-per-row (Subject Code, Subject Name, Marks, Max Marks)
  const singleCode = pickField(normRow, ['subjectcode', 'subcode', 'code']);
  const singleName = pickField(normRow, ['subjectname', 'subname', 'subject']);
  const singleMarksRaw = pickField(normRow, ['marksobtained', 'marks', 'obtainedmarks']);
  const singleMaxRaw = pickField(normRow, ['maxmarks', 'max', 'totalmax']);

  if (singleCode || singleName || singleMarksRaw !== '') {
    const marks = Number(singleMarksRaw);
    const maxMarks = Number(singleMaxRaw || 30);
    if (!singleCode || !singleName || Number.isNaN(marks) || Number.isNaN(maxMarks)) {
      return { error: 'Subject row has missing code/name or invalid numeric marks.' };
    }
    return {
      isSingleSubjectRow: true,
      subjects: [{ subjectCode: singleCode, subjectName: singleName, marksObtained: marks, maxMarks }],
    };
  }

  return { error: 'No subject columns found (use Subject1 Code/Name/Marks/Max or Subject Code/Name/Marks).' };
}

/**
 * Converts an array of raw spreadsheet row objects into validated result records.
 * Optional defaults ({ year, branch, semester, examName, maxMarks }) fill missing columns.
 */
export function parseSpreadsheetRows(rawRows, defaults = {}) {
  const validMap = new Map();
  const rowErrors = [];

  const defaultYear = normalizeAcademicYear(defaults.year || '');
  const defaultBranch = normalizeBranch(defaults.branch || '');
  const defaultSem = defaults.semester ? normalizeSemester(defaults.semester) : 0;
  const defaultExam = String(defaults.examName ?? '').trim();

  rawRows.forEach((rawRow, idx) => {
    const rowNum = idx + 2; // +1 header, +1 1-based index
    const norm = normalizeRowKeys(rawRow);

    const rollNumber = pickField(norm, ['rollnumber', 'rollno', 'roll']);
    const studentName = pickField(norm, ['studentname', 'name']);
    const examName = pickField(norm, ['examname', 'exam', 'ct']) || defaultExam;
    const year = normalizeAcademicYear(pickField(norm, ['year', 'academicyear', 'studentyear'])) || defaultYear;
    const branch = normalizeBranch(pickField(norm, ['branch', 'department', 'dept'])) || defaultBranch;
    const semester = normalizeSemester(pickField(norm, ['semester', 'sem'])) || defaultSem;

    if (!rollNumber || !studentName || !examName || !year || !branch || !semester) {
      rowErrors.push(
        `Row ${rowNum}: Missing required field (Roll Number, Student Name, Exam, Year, Branch, or Semester).`
      );
      return;
    }

    const parsedSubs = parseSubjectsFromRow(norm);
    if (parsedSubs.error) {
      rowErrors.push(`Row ${rowNum} (${rollNumber}): ${parsedSubs.error}`);
      return;
    }

    const key = buildResultKey({ rollNumber, examName, year, branch, semester });
    if (parsedSubs.isSingleSubjectRow && validMap.has(key)) {
      const existing = validMap.get(key);
      existing.subjects.push(...parsedSubs.subjects);
      const totals = calculateTotals(existing.subjects);
      existing.totalMarks = totals.totalMarks;
      existing.outOf = totals.outOf;
    } else {
      const totals = calculateTotals(parsedSubs.subjects);
      validMap.set(key, {
        rollNumber,
        studentName,
        examName,
        year,
        branch,
        semester,
        subjects: parsedSubs.subjects,
        totalMarks: totals.totalMarks,
        outOf: totals.outOf,
      });
    }
  });

  return {
    validRecords: Array.from(validMap.values()),
    rowErrors,
  };
}

/**
 * Reads an uploaded .xlsx, .xls, or .csv File and returns validated result records.
 */
export async function parseExcelFile(file, defaults = {}) {
  if (!file) throw new Error('Please choose an Excel or CSV file.');

  const lowerName = file.name.toLowerCase();
  if (window.XLSX) {
    const buffer = await file.arrayBuffer();
    const workbook = window.XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) throw new Error('The uploaded workbook has no sheets.');
    const sheet = workbook.Sheets[firstSheetName];
    const rows = window.XLSX.utils.sheet_to_json(sheet, { defval: '' });
    if (!rows.length) throw new Error('The Excel sheet is empty.');
    return parseSpreadsheetRows(rows, defaults);
  }

  // Fallback for offline mode with CSV
  if (lowerName.endsWith('.csv')) {
    const text = await file.text();
    const rows = parseCsvText(text);
    if (!rows.length) throw new Error('The CSV file is empty.');
    return parseSpreadsheetRows(rows, defaults);
  }

  throw new Error('Excel library could not load (check internet connection or upload a .csv file).');
}

/**
 * Generates and downloads a clean Sample Excel Template showing mixed Sem 1 & Sem 2 rows.
 */
export function downloadSampleExcelTemplate() {
  const sampleRows = [
    {
      'Roll Number': '220101',
      'Student Name': 'Aarav Sharma',
      Exam: 'CT-1',
      Year: '1st Year',
      Branch: 'CSE',
      Semester: 1,
      'Subject1 Code': 'CS101',
      'Subject1 Name': 'Programming in C',
      'Subject1 Marks': 26,
      'Subject1 Max': 30,
      'Subject2 Code': 'MA101',
      'Subject2 Name': 'Engineering Maths I',
      'Subject2 Marks': 24,
      'Subject2 Max': 30,
    },
    {
      'Roll Number': '220101',
      'Student Name': 'Aarav Sharma',
      Exam: 'CT-2',
      Year: '1st Year',
      Branch: 'CSE',
      Semester: 2,
      'Subject1 Code': 'CS201',
      'Subject1 Name': 'Data Structures',
      'Subject1 Marks': 28,
      'Subject1 Max': 30,
      'Subject2 Code': 'EC201',
      'Subject2 Name': 'Digital Logic',
      'Subject2 Marks': 25,
      'Subject2 Max': 30,
    },
  ];

  if (window.XLSX) {
    const worksheet = window.XLSX.utils.json_to_sheet(sampleRows);
    const workbook = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(workbook, worksheet, 'Results');
    window.XLSX.writeFile(workbook, 'ct-result-sample-template.xlsx');
    return;
  }

  const headers = Object.keys(sampleRows[0]);
  const lines = [
    headers.join(','),
    ...sampleRows.map((row) => headers.map((h) => `"${String(row[h]).replace(/"/g, '""')}"`).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ct-result-sample-template.csv';
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Exports an array of results to an Excel (.xlsx) or CSV file.
 */
export function exportResultsToExcel(results = [], fileNamePrefix = 'ct-results-export') {
  if (!results.length) {
    throw new Error('No results available to export.');
  }

  const rows = results.map((r) => {
    const row = {
      'Roll Number': r.rollNumber,
      'Student Name': r.studentName,
      Exam: r.examName,
      Year: r.year || '',
      Branch: r.branch,
      Semester: r.semester,
      'Total Marks': r.totalMarks,
      'Out Of': r.outOf,
    };
    (r.subjects || []).forEach((s, i) => {
      const idx = i + 1;
      row[`Subject${idx} Code`] = s.subjectCode;
      row[`Subject${idx} Name`] = s.subjectName;
      row[`Subject${idx} Marks`] = s.marksObtained;
      row[`Subject${idx} Max`] = s.maxMarks;
    });
    return row;
  });

  if (window.XLSX) {
    const worksheet = window.XLSX.utils.json_to_sheet(rows);
    const workbook = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(workbook, worksheet, 'Results');
    window.XLSX.writeFile(workbook, `${fileNamePrefix}.xlsx`);
    return;
  }

  const allHeaders = Array.from(
    rows.reduce((set, r) => {
      Object.keys(r).forEach((k) => set.add(k));
      return set;
    }, new Set())
  );
  const lines = [
    allHeaders.join(','),
    ...rows.map((r) => allHeaders.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileNamePrefix}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
