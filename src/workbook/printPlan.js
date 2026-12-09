import { activeStudents, makeReportModel, makeTableModel, range, simpleSheetModel } from './model.js';

export const SHEET_SOURCE = { quarterly: 'A', exam: 'Exam', selfStudy: 'Intr', patrakB1: 'B(1)', patrakB2: 'B(2)', results: 'C', resultSummary: 'Result', students: 'Stu', top3: 'Top 3', cTitle: 'C Title', bTitle: 'B Title', instructions: 'Instr', rank: 'Result' };
export const REPORT_SOURCE = { marksheet: 'MS', progress: 'F', combined: 'MF', combinedTerm: 'MF (1)' };
export const PAGE_PIXELS = { portrait: { width: 793.7008, height: 1122.5197 }, landscape: { width: 1122.5197, height: 793.7008 } };
const sum = (list) => list.reduce((a, b) => a + b, 0);

export function pageGeometry(model, rows, cols, fit = false, orientation) {
  const t = model.template, meta = t.print;
  orientation ||= meta.orientation;
  const paper = PAGE_PIXELS[orientation];
  const margins = { left: meta.margins.left * 96, right: meta.margins.right * 96, top: meta.margins.top * 96, bottom: meta.margins.bottom * 96 };
  const width = sum(cols.map((c) => t.cols[c - 1] || 60));
  const height = sum(rows.map((r) => t.rows[r - 1] || 30));
  const availableWidth = paper.width - margins.left - margins.right;
  const availableHeight = paper.height - margins.top - margins.bottom;
  const scale = fit ? Math.min(availableWidth / width, availableHeight / height) : Math.min(meta.scale || 1, availableWidth / width);
  return { paper, margins, width, height, scale, orientation, availableHeight };
}

export function paginateTable(model, groups, title) {
  const t = model.template;
  const body = t.bodyRow;
  const pages = [];
  if (t.bounds[3] < body) return pages;
  for (let group = 0; group < groups.length; group++) {
    const cols = groups[group];
    let next = body, first = true;
    while (next <= t.bounds[3]) {
      const repeatStart = t.print.repeatRows ? Number(t.print.repeatRows.replaceAll('$', '').split(':')[0]) : t.bounds[1];
      const headers = range(first ? t.bounds[1] : repeatStart, body - 1);
      const g = pageGeometry(model, headers, cols);
      const capacity = (g.availableHeight - 18) / g.scale;
      let used = sum(headers.map((r) => t.rows[r - 1])), end = next;
      while (end <= t.bounds[3] && used + t.rows[end - 1] <= capacity) { used += t.rows[end - 1]; end++; }
      if (end === next) end++;
      const rows = [...headers, ...range(next, end - 1)];
      pages.push({ model, rows, cols, title, section: group + 1, groupCount: groups.length, firstStudent: next - body + 1, lastStudent: end - body, ...pageGeometry(model, rows, cols) });
      next = end; first = false;
    }
  }
  return pages;
}

export function printColumnGroups(name) {
  if (name === 'C') return [range(2, 10), [2, ...range(11, 26)], [2, ...range(27, 42)], [2, ...range(43, 56)]];
  if (name === 'A' || name === 'Intr') return [range(1, 7), [1, 2, ...range(9, 13)]];
  if (name === 'Exam') return [range(1, 7), [1, 2, ...range(8, 12)]];
  if (name.startsWith('B(')) return [range(1, 24), [...range(1, 4), ...range(25, 45)]];
  if (name === 'Stu') return [range(1, 6), [1, 2, ...range(7, 10)], [1, 2, ...range(11, 14)]];
  return [range(2, 20)];
}

export function reportPages(state, sheetId, selection = {}) {
  const source = REPORT_SOURCE[sheetId];
  const students = activeStudents(state);
  if (!students.length) return [];
  const selected = students.find((s) => s.id === selection.selectedId) ?? students[0];
  const combined = source === 'MF' || source === 'MF (1)';
  let pairs;
  if (selection.selectedId === 'all') {
    pairs = combined ? students.map((s) => [s, null]) : students.filter((_, i) => i % 2 === 0).map((s, i) => [s, students[i * 2 + 1]]);
  } else {
    const next = selection.secondId === '' ? null : students.find((s) => s.id === selection.secondId) ?? students[students.indexOf(selected) + 1];
    pairs = [[selected, combined ? null : next]];
  }
  return pairs.map(([left, right]) => {
    const model = makeReportModel(state, source, left, right), t = model.template;
    const rows = range(t.bounds[1], t.bounds[3]), cols = range(t.bounds[0], t.bounds[2]);
    return { model, rows, cols, title: `${left.rollNumber}. ${left.name}${right ? ` / ${right.rollNumber}. ${right.name}` : ''}`, report: true, ...pageGeometry(model, rows, cols, true) };
  });
}

export function buildPrintPages(state, sheetId, selection = {}) {
  if (REPORT_SOURCE[sheetId]) return reportPages(state, sheetId, selection);
  if (sheetId === 'term1' || sheetId === 'term2') {
    return ['A', 'Exam', 'Intr'].flatMap((source) => paginateTable(makeTableModel(state, source), [printColumnGroups(source)[sheetId === 'term1' ? 0 : 1]], { A: 'ત્રિમાસિક મૂલ્યાંકન', Exam: 'સત્રાંત કસોટી', Intr: 'સ્વ-અધ્યયન' }[source]));
  }
  const source = SHEET_SOURCE[sheetId];
  if (!source) return [];
  if (['Top 3', 'C Title', 'B Title', 'Instr'].includes(source)) {
    const model = simpleSheetModel(state, source), t = model.template;
    const rows = range(t.bounds[1], t.bounds[3]), cols = range(t.bounds[0], t.bounds[2]);
    return [{ model, rows, cols, title: source, ...pageGeometry(model, rows, cols, true) }];
  }
  return paginateTable(makeTableModel(state, source), printColumnGroups(source), source);
}
