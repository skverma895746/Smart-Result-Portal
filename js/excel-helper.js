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

const METADATA_SYNONYMS = {
  rollNumber: [
    'rollnumber',
    'rollno',
    'roll',
    'enrollmentno',
    'enrollmentnumber',
    'enrollment',
    'regno',
    'registrationno',
    'universityrollno',
    'univrollno',
    'studentid',
  ],
  studentName: ['studentname', 'name', 'candidate', 'candidatename', 'fullname'],
  examName: ['examname', 'exam', 'test', 'testname', 'assessment'],
  year: ['year', 'academicyear', 'studentyear', 'yr'],
  branch: ['branch', 'department', 'dept', 'course', 'stream', 'program'],
  semester: ['semester', 'sem'],
};

const IGNORED_HEADER_KEYS = new Set([
  'srno',
  'sno',
  'serialno',
  'slno',
  'no',
  'total',
  'totalmarks',
  'outof',
  'maxtotal',
  'grandtotal',
  'percentage',
  'percent',
  'pct',
  'result',
  'status',
  'grade',
  'remarks',
  'remark',
  'passfail',
]);

const EXAM_HEADER_PATTERNS = [
  { regex: /^ct[\s_-]*1$/i, label: 'CT-1' },
  { regex: /^ct[\s_-]*2$/i, label: 'CT-2' },
  { regex: /^ct[\s_-]*3$/i, label: 'CT-3' },
  { regex: /^re[\s_-]*test$/i, label: 'Re-Test' },
  { regex: /^mid[\s_-]*sem$/i, label: 'Mid-Sem' },
  { regex: /^ut[\s_-]*1$/i, label: 'UT-1' },
  { regex: /^ut[\s_-]*2$/i, label: 'UT-2' },
  { regex: /^sessional[\s_-]*1$/i, label: 'Sessional-1' },
  { regex: /^sessional[\s_-]*2$/i, label: 'Sessional-2' },
];

function matchExamHeader(header) {
  const trimmed = String(header ?? '').trim();
  for (const pat of EXAM_HEADER_PATTERNS) {
    if (pat.regex.test(trimmed)) return pat.label;
  }
  return '';
}

function findMatchingHeader(headers, candidates) {
  for (const cand of candidates) {
    const found = headers.find((h) => cleanKey(h) === cand);
    if (found) return found;
  }
  return '';
}

function getRowVal(rawRow, normRow, mappedHeader, fallbackCandidates = []) {
  if (mappedHeader && rawRow[mappedHeader] !== undefined && String(rawRow[mappedHeader]).trim() !== '') {
    return String(rawRow[mappedHeader]).trim();
  }
  if (mappedHeader) return '';
  for (const cand of fallbackCandidates) {
    const val = normRow[cand];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
}

/**
 * Parses a marks cell like "25" or "25/30" -> { marks: 25, max: 30 | null }.
 */
function parseMarksCell(val, defaultMax = 30) {
  const str = String(val ?? '').trim();
  if (!str) return null;
  if (str.includes('/')) {
    const [mStr, maxStr] = str.split('/').map((s) => s.trim());
    const marks = Number(mStr);
    const max = Number(maxStr);
    if (Number.isNaN(marks) || Number.isNaN(max)) return null;
    return { marks, maxMarks: max };
  }
  const marks = Number(str);
  if (Number.isNaN(marks)) return null;
  return { marks, maxMarks: defaultMax };
}

/**
 * Parses a subject header like "CS301 (DSA)", "CS301 - DSA", "CS301: DSA", or "Maths".
 */
function parseSubjectHeaderInfo(header, indexFallback) {
  const h = String(header ?? '').trim();
  // Pattern: "CS301 (Data Structures)"
  const parenMatch = h.match(/^([A-Za-z0-9._-]+)\s*\((.+)\)$/);
  if (parenMatch) {
    return { subjectCode: parenMatch[1].trim(), subjectName: parenMatch[2].trim() };
  }
  // Pattern: "CS301 - Data Structures" or "CS301: Data Structures"
  const sepMatch = h.match(/^([A-Za-z]{1,6}[0-9]{2,5}[A-Za-z0-9]*)\s*[-:|]\s*(.+)$/);
  if (sepMatch) {
    return { subjectCode: sepMatch[1].trim(), subjectName: sepMatch[2].trim() };
  }
  return { subjectCode: `SUB${indexFallback}`, subjectName: h };
}

/**
 * Auto-detects column mapping and sheet layout from header names & sample rows.
 */
export function detectSpreadsheetMapping(headers, rawRows = [], customMappingOverride = null) {
  const mapping = {
    rollNumber: findMatchingHeader(headers, METADATA_SYNONYMS.rollNumber),
    studentName: findMatchingHeader(headers, METADATA_SYNONYMS.studentName),
    examName: findMatchingHeader(headers, METADATA_SYNONYMS.examName),
    year: findMatchingHeader(headers, METADATA_SYNONYMS.year),
    branch: findMatchingHeader(headers, METADATA_SYNONYMS.branch),
    semester: findMatchingHeader(headers, METADATA_SYNONYMS.semester),
    subjectCode: findMatchingHeader(headers, ['subjectcode', 'subcode', 'code']),
    subjectName: findMatchingHeader(headers, ['subjectname', 'subname', 'subject']),
    marks: findMatchingHeader(headers, ['marksobtained', 'marks', 'obtainedmarks']),
    maxMarks: findMatchingHeader(headers, ['maxmarks', 'max', 'totalmax']),
    compactSubjects: findMatchingHeader(headers, ['subjects', 'subjectlist']),
    ...(customMappingOverride || {}),
  };

  const hasNumberedCols = headers.some((h) => /^(subject|sub)\s*1\s*(code|name|marks|ct)/i.test(h.trim()));
  const examColumns = headers
    .map((h) => ({ header: h, examLabel: matchExamHeader(h) }))
    .filter((item) => item.examLabel);

  const usedMetaHeaders = new Set(
    Object.values(mapping).filter(Boolean).map((h) => cleanKey(h))
  );

  // Determine candidate direct subject headers (non-metadata, non-ignored, non-exam-only)
  const directSubjectHeaders = headers.filter((h) => {
    const ck = cleanKey(h);
    if (!ck || usedMetaHeaders.has(ck) || IGNORED_HEADER_KEYS.has(ck)) return false;
    if (matchExamHeader(h)) return false;
    if (/^(subject|sub|code|marks|max)\s*\d+/i.test(h.trim())) return false;
    // Check that at least one row has a parseable mark or non-empty numeric value
    return rawRows.some((r) => parseMarksCell(r[h]) !== null);
  });

  let layout = 'numbered';
  if (hasNumberedCols) {
    layout = 'numbered';
  } else if (mapping.compactSubjects) {
    layout = 'compact';
  } else if (mapping.subjectCode || mapping.subjectName) {
    layout = examColumns.length > 0 ? 'row_per_subject_multi_ct' : 'row_per_subject';
  } else if (directSubjectHeaders.length > 0) {
    layout = 'header_subjects';
  } else if (examColumns.length > 0) {
    layout = 'header_exams_single_subject';
  }

  return {
    layout,
    mapping,
    examColumns,
    directSubjectHeaders,
  };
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

  return matrixToRowObjects(rows);
}

/**
 * Converts a 2D sheet matrix into { headers, rawRows }, automatically skipping leading title/banner rows.
 */
function matrixToRowObjects(matrix) {
  const nonEmpty = matrix.filter((r) => r.some((v) => String(v ?? '').trim() !== ''));
  if (nonEmpty.length < 2) return [];

  // Find the first row that looks like a header row (>= 3 non-empty cells)
  let headerIdx = nonEmpty.findIndex(
    (r) => r.filter((v) => String(v ?? '').trim() !== '').length >= 3
  );
  if (headerIdx === -1) headerIdx = 0;

  const headers = nonEmpty[headerIdx].map((h, i) => {
    const clean = String(h ?? '').trim();
    return clean || `Column_${i + 1}`;
  });

  return nonEmpty.slice(headerIdx + 1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] ?? '';
    });
    return obj;
  });
}

function upsertGroupedResult(validMap, { rollNumber, studentName, examName, year, branch, semester, subjects }) {
  const key = buildResultKey({ rollNumber, examName, year, branch, semester });
  if (validMap.has(key)) {
    const existing = validMap.get(key);
    existing.subjects.push(...subjects);
    const totals = calculateTotals(existing.subjects);
    existing.totalMarks = totals.totalMarks;
    existing.outOf = totals.outOf;
  } else {
    const totals = calculateTotals(subjects);
    validMap.set(key, {
      rollNumber,
      studentName,
      examName,
      year,
      branch,
      semester,
      subjects: [...subjects],
      totalMarks: totals.totalMarks,
      outOf: totals.outOf,
    });
  }
}

/**
 * Converts raw spreadsheet row objects into validated result records across ALL supported layouts.
 */
export function parseSpreadsheetRows(rawRows, defaults = {}, customMappingOverride = null) {
  const validMap = new Map();
  const rowErrors = [];
  if (!rawRows || rawRows.length === 0) {
    return { validRecords: [], rowErrors: [], detectedMode: 'empty', mappingUsed: {}, headers: [] };
  }

  const headers = Object.keys(rawRows[0] || {});
  const auto = detectSpreadsheetMapping(headers, rawRows, customMappingOverride);
  const mapping = auto.mapping;
  const layout = auto.layout;

  const defaultYear = normalizeAcademicYear(defaults.year || '');
  const defaultBranch = normalizeBranch(defaults.branch || '');
  const defaultSem = defaults.semester ? normalizeSemester(defaults.semester) : 0;
  const defaultExam = String(defaults.examName ?? '').trim();
  const defaultMaxMarks = Number(defaults.maxMarks || 30);

  rawRows.forEach((rawRow, idx) => {
    const rowNum = idx + 2;
    const norm = normalizeRowKeys(rawRow);

    const rollNumber = getRowVal(rawRow, norm, mapping.rollNumber, METADATA_SYNONYMS.rollNumber);
    const studentName = getRowVal(rawRow, norm, mapping.studentName, METADATA_SYNONYMS.studentName);
    const year =
      normalizeAcademicYear(getRowVal(rawRow, norm, mapping.year, METADATA_SYNONYMS.year)) || defaultYear;
    const branch =
      normalizeBranch(getRowVal(rawRow, norm, mapping.branch, METADATA_SYNONYMS.branch)) || defaultBranch;
    const semester =
      normalizeSemester(getRowVal(rawRow, norm, mapping.semester, METADATA_SYNONYMS.semester)) || defaultSem;
    const rowExamName = getRowVal(rawRow, norm, mapping.examName, METADATA_SYNONYMS.examName) || defaultExam;

    if (!rollNumber || !studentName || !year || !branch || !semester) {
      rowErrors.push(
        `Row ${rowNum}: Missing Roll Number, Student Name, Year, Branch, or Semester (you can set fallback defaults above).`
      );
      return;
    }

    // 1. Numbered multi-subject columns (supports both Subject1 Marks AND Subject1 CT-1 / CT-2!)
    if (layout === 'numbered') {
      const perExamSubjects = new Map(); // examName -> Subject[]
      let foundAnySubject = false;

      for (let i = 1; i <= 15; i++) {
        const code = getRowVal(rawRow, norm, '', [`subject${i}code`, `sub${i}code`, `code${i}`]);
        const name = getRowVal(rawRow, norm, '', [`subject${i}name`, `sub${i}name`, `subject${i}`]);
        const maxRaw = getRowVal(rawRow, norm, '', [`subject${i}max`, `subject${i}maxmarks`, `sub${i}max`, `max${i}`]);
        const maxMarks = Number(maxRaw || defaultMaxMarks);

        // Check standard single marks column first
        const marksRaw = getRowVal(rawRow, norm, '', [
          `subject${i}marks`,
          `subject${i}marksobtained`,
          `sub${i}marks`,
          `marks${i}`,
        ]);

        if (marksRaw !== '' && (code || name)) {
          foundAnySubject = true;
          const parsed = parseMarksCell(marksRaw, maxMarks);
          if (!parsed || !code || !name) {
            rowErrors.push(`Row ${rowNum} (${rollNumber}): Subject ${i} has incomplete or invalid marks.`);
            return;
          }
          if (!rowExamName) {
            rowErrors.push(`Row ${rowNum} (${rollNumber}): Exam name is missing.`);
            return;
          }
          const list = perExamSubjects.get(rowExamName) || [];
          list.push({ subjectCode: code, subjectName: name, marksObtained: parsed.marks, maxMarks: parsed.maxMarks });
          perExamSubjects.set(rowExamName, list);
        }

        // Also check Subject{i} CT-1 / CT-2 / CT-3 / Re-Test columns
        EXAM_HEADER_PATTERNS.forEach(({ label }) => {
          const ctKey = cleanKey(`subject${i}${label}`);
          const subCtKey = cleanKey(`sub${i}${label}`);
          const ctVal = norm[ctKey] ?? norm[subCtKey];
          if (ctVal !== undefined && String(ctVal).trim() !== '' && (code || name)) {
            foundAnySubject = true;
            const parsed = parseMarksCell(ctVal, maxMarks);
            if (!parsed) return;
            const list = perExamSubjects.get(label) || [];
            list.push({
              subjectCode: code || `SUB${i}`,
              subjectName: name || `Subject ${i}`,
              marksObtained: parsed.marks,
              maxMarks: parsed.maxMarks,
            });
            perExamSubjects.set(label, list);
          }
        });
      }

      if (!foundAnySubject || perExamSubjects.size === 0) {
        rowErrors.push(`Row ${rowNum} (${rollNumber}): No valid subjects/marks found.`);
        return;
      }

      perExamSubjects.forEach((subjects, exam) => {
        upsertGroupedResult(validMap, {
          rollNumber,
          studentName,
          examName: exam,
          year,
          branch,
          semester,
          subjects,
        });
      });
      return;
    }

    // 2. Compact "Subjects" column
    if (layout === 'compact') {
      const compact = getRowVal(rawRow, norm, mapping.compactSubjects, ['subjects', 'subjectlist']);
      if (!rowExamName || !compact) {
        rowErrors.push(`Row ${rowNum} (${rollNumber}): Missing Exam or Subjects list.`);
        return;
      }
      const subjects = [];
      const parts = compact.split(';').map((p) => p.trim()).filter(Boolean);
      for (const part of parts) {
        const [code, name, marksStr, maxStr] = part.split(':').map((s) => (s ?? '').trim());
        const marks = Number(marksStr);
        const maxMarks = Number(maxStr || defaultMaxMarks);
        if (!code || !name || Number.isNaN(marks) || Number.isNaN(maxMarks)) {
          rowErrors.push(`Row ${rowNum} (${rollNumber}): Invalid subject "${part}". Expected Code:Name:Marks:Max.`);
          return;
        }
        subjects.push({ subjectCode: code, subjectName: name, marksObtained: marks, maxMarks });
      }
      if (subjects.length === 0) {
        rowErrors.push(`Row ${rowNum} (${rollNumber}): Empty Subjects column.`);
        return;
      }
      upsertGroupedResult(validMap, {
        rollNumber,
        studentName,
        examName: rowExamName,
        year,
        branch,
        semester,
        subjects,
      });
      return;
    }

    // 3. Row-per-subject with multiple top-row CT columns (CT-1, CT-2, CT-3...)
    if (layout === 'row_per_subject_multi_ct') {
      const code = getRowVal(rawRow, norm, mapping.subjectCode, ['subjectcode', 'subcode', 'code']);
      const name = getRowVal(rawRow, norm, mapping.subjectName, ['subjectname', 'subname', 'subject']);
      const maxRaw = getRowVal(rawRow, norm, mapping.maxMarks, ['maxmarks', 'max', 'totalmax']);
      const maxMarks = Number(maxRaw || defaultMaxMarks);

      if (!code && !name) {
        rowErrors.push(`Row ${rowNum} (${rollNumber}): Missing Subject Code/Name.`);
        return;
      }

      let addedCount = 0;
      auto.examColumns.forEach(({ header, examLabel }) => {
        const parsed = parseMarksCell(rawRow[header], maxMarks);
        if (!parsed) return;
        addedCount += 1;
        upsertGroupedResult(validMap, {
          rollNumber,
          studentName,
          examName: examLabel,
          year,
          branch,
          semester,
          subjects: [
            {
              subjectCode: code || name.slice(0, 6).toUpperCase(),
              subjectName: name || code,
              marksObtained: parsed.marks,
              maxMarks: parsed.maxMarks,
            },
          ],
        });
      });

      if (addedCount === 0) {
        rowErrors.push(`Row ${rowNum} (${rollNumber}): No numeric marks found in CT columns.`);
      }
      return;
    }

    // 4. Standard Row-per-subject (Subject Code, Subject Name, Marks, Max Marks)
    if (layout === 'row_per_subject') {
      const code = getRowVal(rawRow, norm, mapping.subjectCode, ['subjectcode', 'subcode', 'code']);
      const name = getRowVal(rawRow, norm, mapping.subjectName, ['subjectname', 'subname', 'subject']);
      const marksRaw = getRowVal(rawRow, norm, mapping.marks, ['marksobtained', 'marks', 'obtainedmarks']);
      const maxRaw = getRowVal(rawRow, norm, mapping.maxMarks, ['maxmarks', 'max', 'totalmax']);
      const parsed = parseMarksCell(marksRaw, Number(maxRaw || defaultMaxMarks));

      if (!rowExamName || !parsed || (!code && !name)) {
        rowErrors.push(`Row ${rowNum} (${rollNumber}): Incomplete subject row or missing Exam.`);
        return;
      }

      upsertGroupedResult(validMap, {
        rollNumber,
        studentName,
        examName: rowExamName,
        year,
        branch,
        semester,
        subjects: [
          {
            subjectCode: code || name.slice(0, 6).toUpperCase(),
            subjectName: name || code,
            marksObtained: parsed.marks,
            maxMarks: parsed.maxMarks,
          },
        ],
      });
      return;
    }

    // 5. Direct Subject Headings in Top Row (e.g. Roll No | Name | CS301 (DSA) | Maths | Physics)
    if (layout === 'header_subjects') {
      if (!rowExamName) {
        rowErrors.push(`Row ${rowNum} (${rollNumber}): Exam name missing (add Exam column or select Default Exam).`);
        return;
      }
      const subjects = [];
      auto.directSubjectHeaders.forEach((header, idxSub) => {
        const parsed = parseMarksCell(rawRow[header], defaultMaxMarks);
        if (!parsed) return;
        const info = parseSubjectHeaderInfo(header, idxSub + 1);
        subjects.push({
          subjectCode: info.subjectCode,
          subjectName: info.subjectName,
          marksObtained: parsed.marks,
          maxMarks: parsed.maxMarks,
        });
      });

      if (subjects.length === 0) {
        rowErrors.push(`Row ${rowNum} (${rollNumber}): No numeric subject marks found in row.`);
        return;
      }
      upsertGroupedResult(validMap, {
        rollNumber,
        studentName,
        examName: rowExamName,
        year,
        branch,
        semester,
        subjects,
      });
      return;
    }

    // 6. Top-row CT-1 / CT-2 / CT-3 columns for single subject (no Subject Code/Name column)
    if (layout === 'header_exams_single_subject') {
      const maxRaw = getRowVal(rawRow, norm, mapping.maxMarks, ['maxmarks', 'max', 'totalmax']);
      const maxMarks = Number(maxRaw || defaultMaxMarks);
      const fallbackSubName = defaults.subjectName || 'Internal Assessment';
      const fallbackSubCode = defaults.subjectCode || 'SUB1';

      let addedCount = 0;
      auto.examColumns.forEach(({ header, examLabel }) => {
        const parsed = parseMarksCell(rawRow[header], maxMarks);
        if (!parsed) return;
        addedCount += 1;
        upsertGroupedResult(validMap, {
          rollNumber,
          studentName,
          examName: examLabel,
          year,
          branch,
          semester,
          subjects: [
            {
              subjectCode: fallbackSubCode,
              subjectName: fallbackSubName,
              marksObtained: parsed.marks,
              maxMarks: parsed.maxMarks,
            },
          ],
        });
      });

      if (addedCount === 0) {
        rowErrors.push(`Row ${rowNum} (${rollNumber}): No numeric marks found in CT columns.`);
      }
    }
  });

  const modeLabels = {
    numbered: 'Multi-Subject Columns',
    compact: 'Compact Subjects Column',
    row_per_subject: 'Row-per-Subject',
    row_per_subject_multi_ct: 'Row-per-Subject + Top-Row CT Columns',
    header_subjects: 'Direct Subject Headings',
    header_exams_single_subject: 'Top-Row CT Columns',
  };

  return {
    validRecords: Array.from(validMap.values()),
    rowErrors,
    detectedMode: modeLabels[layout] || layout,
    mappingUsed: mapping,
    headers,
  };
}

/**
 * Reads an uploaded .xlsx, .xls, or .csv File and returns raw rows + parsed result records.
 */
export async function parseExcelFile(file, defaults = {}, customMappingOverride = null) {
  if (!file) throw new Error('Please choose an Excel or CSV file.');

  const lowerName = file.name.toLowerCase();
  let rawRows = [];

  if (window.XLSX) {
    const buffer = await file.arrayBuffer();
    const workbook = window.XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) throw new Error('The uploaded workbook has no sheets.');
    const sheet = workbook.Sheets[firstSheetName];
    const matrix = window.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    rawRows = matrixToRowObjects(matrix);
    if (!rawRows.length) throw new Error('The Excel sheet is empty.');
  } else if (lowerName.endsWith('.csv')) {
    const text = await file.text();
    rawRows = parseCsvText(text);
    if (!rawRows.length) throw new Error('The CSV file is empty.');
  } else {
    throw new Error('Excel library could not load (check internet connection or upload a .csv file).');
  }

  const parsed = parseSpreadsheetRows(rawRows, defaults, customMappingOverride);
  return { ...parsed, rawRows };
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
