import templates from '../data/excelTemplates.json' with { type: 'json' };
import { calculateStudentResult, calculateClassResults, SUBJECTS } from '../../server/calculations.js';

export { templates };
export const activeStudents = (state) => state.students.filter((s) => s.isRemoved !== true);
export const range = (start, end) => Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => start + i);
export function columnName(n) { let v = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) v = String.fromCharCode(65 + (n - 1) % 26) + v; return v; }
export function dateText(value) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : value || ''; }
const schoolCells = { C3: 'schoolName', C4: 'diseCode', C5: 'village', C6: 'taluka', C7: 'district', C8: 'payCenterName', C9: 'crc', C10: 'academicYear', C11: 'teacherName', C12: 'annualResultDate', C13: 'workingDays', F4: 'grade', F5: 'section', F6: 'registerCount' };
function schoolValue(address, state) { const key = schoolCells[address.replaceAll('$', '')]; return key === 'annualResultDate' ? dateText(state.school[key]) : state.school[key] ?? ''; }
function headerValue(cell, state) {
  if (!cell.f) return cell.v ?? '';
  let formula = cell.f.replaceAll('$', '');
  const conditional = /^=IF\([^,]+,"",(.+)\)$/.exec(formula);
  if (conditional) formula = conditional[1];
  if (formula.includes('&')) return [...formula.matchAll(/"([^"]*)"|School!([A-Z]+\d+)/g)].map((m) => m[1] ?? schoolValue(m[2], state)).join('');
  const school = /School!([A-Z]+\d+)/.exec(formula);
  if (school) return schoolValue(school[1], state);
  return '';
}

export function tableTemplate(name, count) {
  const source = templates.sheets[name];
  if (!source.bodyRow) return source;
  const first = source.bodyRow;
  const base = source.cells.filter((c) => c.r === first);
  const cells = source.cells.filter((c) => c.r < first);
  for (let i = 0; i < count; i++) cells.push(...base.map((c) => ({ ...c, r: first + i })));
  const rows = [...source.rows];
  for (let i = 0; i < count; i++) rows[first + i - 1] = source.rows[first - 1];
  return { ...source, cells, rows, bounds: [source.bounds[0], source.bounds[1], source.bounds[2], first + count - 1] };
}

export function makeTableModel(state, name) {
  const students = activeStudents(state);
  const template = tableTemplate(name, students.length);
  const results = new Map(calculateClassResults(state).map((x) => [x.studentId, x]));
  const term = name === 'B(2)' ? 'term2' : 'term1';
  const mode = state.settings.resultMode;
  function value(cell) {
    const r = cell.r, c = cell.c;
    if (name === 'C' && r === 5 && c === 3) return mode === 'annual' ? 'વાર્ષિક' : 'સત્રાંત';
    if (name === 'C' && r === 11 && [17, 25, 33, 41, 49].includes(c)) return mode === 'annual' ? 200 : 100;
    if (name === 'C' && ((r === 12 && c === 53) || (r === 8 && c === 55))) return mode === 'annual' ? 1200 : 700;
    if (name === 'C' && r === 5 && c === 53) return 'તમામ વિષયોના ગુણ + પત્રક-B';
    if (!template.bodyRow || r < template.bodyRow) return headerValue(cell, state);
    const student = students[r - template.bodyRow];
    if (!student) return '';
    const result = results.get(student.id);
    if (['A', 'Exam', 'Intr'].includes(name)) {
      if (c === 1) return student.rollNumber;
      if (c === 2) return student.name;
      const start = name === 'Exam' ? 8 : 9;
      const t = c >= start ? 'term2' : 'term1';
      const index = c >= start ? c - start : c - 3;
      const subject = SUBJECTS[index]?.id;
      return subject ? state.marks[student.id]?.[t]?.[subject]?.[{ A: 'quarterly', Exam: 'exam', Intr: 'selfStudy' }[name]] ?? '' : '';
    }
    if (name.startsWith('B(')) {
      if (c === 1) return student.rollNumber;
      if (c === 2) return student.name;
      const ratings = state.patrakB[student.id]?.[term] ?? [];
      if (c >= 5 && c <= 44) return ratings[c - 5] ?? '';
      if (c === 45) return ratings.some((x) => typeof x === 'number') ? ratings.reduce((a, b) => a + (b ?? 0), 0) : '';
      return '';
    }
    if (name === 'Stu') {
      const fields = ['rollNumber', 'name', 'grNumber', 'birthDate', 'gender', 'caste', 'motherName', 'aadhaarDaisNumber', 'address', 'attendanceDays', 'aadhaarNumber', 'penNumber', 'isDisabled', 'isRemoved'];
      const v = student[fields[c - 1]];
      return c === 4 ? dateText(v) : typeof v === 'boolean' ? (v ? 'હા' : 'ના') : v ?? '';
    }
    if (name === 'Result') return resultColumn(result, student, c - 1);
    if (name === 'C') {
      const identity = { 2: student.rollNumber, 3: student.name, 6: student.grNumber, 7: dateText(student.birthDate), 8: student.gender, 9: student.caste, 10: student.attendanceDays };
      if (c <= 10) return identity[c] ?? '';
      if (c <= 50) {
        const subject = result.subjects[Math.floor((c - 11) / 8)];
        const k = (c - 11) % 8;
        return [subject.term1.components.quarterly, subject.term1.components.exam, subject.term1.components.selfStudy, subject.term2.components.quarterly, subject.term2.components.exam, subject.term2.components.selfStudy, subject.score, subject.grade][k] ?? '';
      }
      return ({ 51: result.personalityScore, 52: result.personalityGrade, 53: result.total, 54: result.overallGrade, 55: result.percentage?.toFixed(2), 56: result.status })[c] ?? '';
    }
    return '';
  }
  return { template, value, students };
}

function resultColumn(result, student, index) {
  const values = [student.rollNumber, student.name, ...result.subjects.map((s) => s.score), result.personalityScore, result.total, ...result.subjects.map((s) => s.grade), result.personalityGrade, result.overallGrade, result.percentage === null ? '' : `${result.percentage.toFixed(2)} %`, result.rank ?? '', result.status];
  return values[index - 1] ?? '';
}

export function makeReportModel(state, name, left, right) {
  const template = templates.sheets[name];
  const combined = name === 'MF' || name === 'MF (1)';
  const mode = name === 'MF (1)' ? 'term' : state.settings.resultMode;
  const results = new Map(calculateClassResults(state, mode).map((x) => [x.studentId, x]));
  const showMarks = state.settings.showMarks ?? false;
  function value(cell) {
    const c = cell.c, r = cell.r, address = `${columnName(c)}${r}`;
    if (name !== 'F' && cIn(c, 12, 13)) return '';
    const rightSide = name === 'F' ? c >= 13 : c >= 14;
    const student = combined ? left : rightSide ? right : left;
    if (!student) return '';
    const result = results.get(student.id) ?? calculateStudentResult(state, student.id, mode);
    const markHalf = name !== 'F' && (!combined || !rightSide);
    const localCol = rightSide && name === 'MS' ? c - 12 : c;
    if (markHalf) {
      if (localCol === 10 && r === 7) return student.rollNumber;
      if (localCol === 6 && r >= 10 && r <= 14) return mode === 'term' ? 100 : 200;
      if (localCol === 6 && r === 18) return result.maxTotal;
      if (r >= 10 && r <= 14) {
        const subject = result.subjects[r - 10];
        if (localCol === 7) return showMarks ? subject.score ?? '' : '';
        if (localCol === 8) return subject.grade;
        if (localCol === 9) return mode === 'annual' && subject.grade === 'E' ? (student.isDisabled ? subject.score >= 40 ? 'પાસ' : 'નાપાસ' : result.status === 'પાસ' ? '' : result.status) : '';
      }
      if (localCol === 7 && r >= 9 && r <= 18 && !showMarks) return '';
      if (localCol === 7 && r === 17) return result.personalityScore ?? '';
      if (localCol === 8 && r === 17) return result.personalityGrade;
      if (localCol === 7 && r === 18) return result.total ?? '';
      if (localCol === 8 && r === 18) return result.overallGrade;
      if (localCol === 6 && r === 30 && cell.cs === 2) return dateText(state.settings.reopenDate);
    }
    if (name === 'F' && ['I2', 'T2'].includes(address)) return student.rollNumber;
    if (combined && address === 'U2') return student.rollNumber;
    if (!cell.f) return cell.v ?? '';
    const formula = cell.f.replaceAll('$', '');
    const stuLookup = /VLOOKUP\([^,]+,Stu![^,]+,(\d+),/.exec(formula);
    if (stuLookup) {
      const fields = ['rollNumber', 'name', 'grNumber', 'birthDate', 'gender', 'caste', 'motherName', 'aadhaarDaisNumber', 'address', 'attendanceDays', 'aadhaarNumber', 'penNumber'];
      const field = fields[Number(stuLookup[1]) - 1];
      return field === 'birthDate' ? dateText(student[field]) : student[field] ?? '';
    }
    const resultLookup = /VLOOKUP\([^,]+,Result![^,]+,(\d+),/.exec(formula);
    if (resultLookup) return resultColumn(result, student, Number(resultLookup[1]));
    if (formula.includes('School!')) return headerValue(cell, state);
    return '';
  }
  function hide(cell) {
    if (name === 'MS') return !right && cell.c >= 14;
    if (name === 'F') return !right && cell.c >= 13;
    return false;
  }
  const hideShape = (shape) => !combined && !right && shape.x >= template.cols.slice(0, name === 'F' ? 12 : 13).reduce((a, b) => a + b, 0);
  return { template, value, hide, hideShape, left, right, combined, showMarks };
}
const cIn = (v, min, max) => v >= min && v <= max;

export function simpleSheetModel(state, name) {
  const template = templates.sheets[name];
  const results = calculateClassResults(state);
  return { template, value: (cell) => {
    if (name === 'Top 3' && cell.r >= 9 && cell.r <= 26 && cell.c >= 5 && cell.c <= 8) {
      const group = Math.floor((cell.r - 9) / 3), rank = (cell.r - 9) % 3 + 1;
      const matches = results.filter((r) => group === 0 ? r.rank === rank : r.subjectRanks[SUBJECTS[group - 1].id] === rank);
      const first = matches[0]; if (!first) return '';
      const subject = group ? first.subjects[group - 1] : null;
      return ({ 5: matches.map((s) => s.studentName).join(' / '), 6: subject ? subject.score : first.total, 7: subject ? subject.grade : first.overallGrade, 8: subject ? `${((subject.score / (state.settings.resultMode === 'term' ? 100 : 200)) * 100).toFixed(2)} %` : `${first.percentage?.toFixed(2)} %` })[cell.c];
    }
    return headerValue(cell, state);
  } };
}
