import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeSchoolText } from './legacyText.js';
import { storageMode } from './config.js';
import { loadMongoState, saveMongoState } from './mongoStore.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SCHOOL_TEXT_FIELDS = [
  'schoolName', 'diseCode', 'grade', 'section', 'village', 'taluka', 'district',
  'payCenterName', 'crc', 'academicYear', 'teacherName', 'annualResultDate',
];
const SCHOOL_NUMBER_FIELDS = ['registerCount', 'workingDays'];
const STUDENT_TEXT_FIELDS = [
  'name', 'grNumber', 'birthDate', 'gender', 'caste', 'motherName', 'aadhaarDaisNumber',
  'address', 'aadhaarNumber', 'penNumber',
];
const STUDENT_FIELDS = [
  'id', 'rollNumber', ...STUDENT_TEXT_FIELDS, 'attendanceDays', 'isDisabled', 'isRemoved',
];
const SUBJECTS = ['gujarati', 'math', 'environment', 'english', 'hindi'];
const SCORE_FIELDS = ['quarterly', 'exam', 'selfStudy'];

export const statePath = process.env.STD5_STATE_PATH
  ? path.resolve(process.env.STD5_STATE_PATH)
  : path.join(here, 'data', 'state.json');

function isBlank(value) {
  return value === null || value === undefined || value === '';
}

function validMark(value, max, allowAbsent = false) {
  if (isBlank(value)) return true;
  if (allowAbsent && value === 'AB') return true;
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function validateState(state) {
  if (!isRecord(state)) throw new Error('State must be an object.');
  if (!isRecord(state.school)) throw new Error('School information is missing.');
  for (const field of SCHOOL_TEXT_FIELDS) {
    if (typeof state.school[field] !== 'string') throw new Error(`School information is incomplete (${field}).`);
  }
  for (const field of SCHOOL_NUMBER_FIELDS) {
    if (typeof state.school[field] !== 'number' || !Number.isFinite(state.school[field])) {
      throw new Error(`School information is incomplete (${field}).`);
    }
  }
  if (!Array.isArray(state.students)) throw new Error('Student list must be an array.');
  if (!isRecord(state.marks) || !isRecord(state.patrakB)) throw new Error('Student marks and Patrak B data are missing.');
  if (state.students.length > 100) throw new Error('A class can contain at most 100 students.');
  const ids = state.students.map((student) => isRecord(student) ? student.id : undefined);
  if (ids.some((id) => typeof id !== 'string' || !id.trim())) throw new Error('Each student needs an ID.');
  if (new Set(ids).size !== ids.length) throw new Error('Student IDs must be unique.');

  for (const student of state.students) {
    for (const field of STUDENT_FIELDS) {
      if (!Object.hasOwn(student, field)) throw new Error(`${student.name || 'Student'}: student information is incomplete (${field}).`);
    }
    if (typeof student.rollNumber !== 'number' || !Number.isFinite(student.rollNumber)) {
      throw new Error(`${student.name || 'Student'}: roll number must be numeric.`);
    }
    for (const field of STUDENT_TEXT_FIELDS) {
      if (typeof student[field] !== 'string') throw new Error(`${student.name || 'Student'}: student information is incomplete (${field}).`);
    }
    if (student.attendanceDays !== null && (typeof student.attendanceDays !== 'number' || !Number.isFinite(student.attendanceDays))) {
      throw new Error(`${student.name || 'Student'}: attendance days must be numeric or blank.`);
    }
    if (student.isDisabled !== null && typeof student.isDisabled !== 'boolean') {
      throw new Error(`${student.name || 'Student'}: disability status must be yes, no, or blank.`);
    }
    if (student.isRemoved !== null && typeof student.isRemoved !== 'boolean') {
      throw new Error(`${student.name || 'Student'}: roster status is invalid.`);
    }

    const studentMarks = state.marks[student.id];
    const studentRatings = state.patrakB[student.id];
    if (!isRecord(studentMarks) || !isRecord(studentRatings)) {
      throw new Error(`${student.name || 'Student'}: marks or Patrak B data is incomplete.`);
    }
    for (const term of ['term1', 'term2']) {
      if (!isRecord(studentMarks[term])) throw new Error(`${student.name || 'Student'}: ${term} marks are missing.`);
      for (const subject of SUBJECTS) {
        const marks = studentMarks[term][subject];
        if (!isRecord(marks) || SCORE_FIELDS.some((field) => !Object.hasOwn(marks, field))) {
          throw new Error(`${student.name || 'Student'}: ${term} ${subject} marks are incomplete.`);
        }
        if (!validMark(marks.quarterly, 40)) throw new Error(`${student.name || 'Student'}: quarterly marks must be 0–40.`);
        if (!validMark(marks.exam, 40, true)) throw new Error(`${student.name || 'Student'}: exam marks must be 0–40 or AB.`);
        if (!validMark(marks.selfStudy, 20)) throw new Error(`${student.name || 'Student'}: self-study marks must be 0–20.`);
      }
      const ratings = studentRatings[term];
      if (!Array.isArray(ratings) || ratings.length !== 40 || ratings.some((score) => !validMark(score, 5))) {
        throw new Error(`${student.name || 'Student'}: Patrak B needs 40 scores from 0–5.`);
      }
    }
  }
  if (!isRecord(state.settings) || !['term', 'annual'].includes(state.settings.resultMode)) {
    throw new Error('Choose a valid result mode.');
  }
  return state;
}

async function loadFileState() {
  const raw = await readFile(statePath, 'utf8');
  return normalizeSchoolText(validateState(JSON.parse(raw)));
}

export async function loadState() {
  const state = storageMode === 'mongodb' ? await loadMongoState(loadFileState) : await loadFileState();
  return normalizeSchoolText(validateState(state));
}

export async function saveState(state) {
  state = normalizeSchoolText(state);
  validateState(state);
  if (storageMode === 'mongodb') return saveMongoState(state);
  const directory = path.dirname(statePath);
  await mkdir(directory, { recursive: true });
  const temporaryPath = path.join(directory, `.state-${randomUUID()}.tmp`);
  await writeFile(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  await rename(temporaryPath, statePath);
  return state;
}
