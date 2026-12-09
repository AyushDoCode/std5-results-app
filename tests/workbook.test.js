import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeSchoolText, LEGACY_SCHOOL_TEXT } from '../server/legacyText.js';
import { buildPrintPages } from '../src/workbook/printPlan.js';
import { makeTableModel, makeReportModel, templates } from '../src/workbook/model.js';
import { textWidth } from '../src/workbook/cellLayout.js';
import { collapsedBorders } from '../src/workbook/borders.js';
const seed = JSON.parse(await readFile(new URL('../server/data/state.json', import.meta.url), 'utf8'));

test('merged report boxes share one border with neighbouring cells', () => {
  const b = { kind: 'medium', color: '#000000' };
  const styles = { box: { borders: { left: b, right: b, top: b, bottom: b } } };
  const template = { cols: [40, 40], rows: [20, 20], cells: [
    { r: 1, c: 1, rs: 1, cs: 2, s: 'box' },
    { r: 2, c: 1, rs: 1, cs: 1, s: 'box' },
    { r: 2, c: 2, rs: 1, cs: 1, s: 'box' },
  ] };
  const edges = collapsedBorders(template, [1, 2], [1, 2], styles);
  assert.equal(edges.filter((e) => e.y1 === 20 && e.y2 === 20).length, 1);
  assert.equal(edges.filter((e) => e.x1 === 40 && e.x2 === 40).length, 1);
  assert.equal(edges.length, 6);
});

test('reopening date appears only in the yellow date boxes', () => {
  const state = structuredClone(seed); state.settings.reopenDate = '2026-12-24';
  for (const name of ['MS', 'MF', 'MF (1)']) {
    const model = makeReportModel(state, name, state.students[0], state.students[1]);
    const dates = model.template.cells.filter((c) => model.value(c) === '24-12-2026');
    assert.equal(dates.length, name === 'MS' ? 2 : name === 'MF' ? 1 : 0);
    assert.ok(dates.every((c) => c.r === 30 && c.cs === 2));
  }
});

test('Excel light theme stays white with black report headings and visible stamp text', () => {
  for (const name of ['MS', 'F', 'MF', 'MF (1)']) {
    const sheet = templates.sheets[name];
    const heading = sheet.cells.find((c) => c.f?.includes('School!C3'));
    const style = templates.styles[heading.s];
    assert.equal(style.color.toLowerCase(), '#000000', name);
    assert.equal(style.fill.toLowerCase(), '#ffffff', name);
    for (const shape of sheet.shapes.filter((s) => !s.target)) {
      assert.equal(shape.kind, 'flowChartConnector');
      assert.equal(shape.color, '#bfbfbf');
    }
  }
  for (const sheet of Object.values(templates.sheets)) {
    assert.ok(sheet.cells.every((c) => templates.styles[c.s].fill?.toLowerCase() !== '#000000'), sheet.name);
  }
});

test('Excel notes extend through empty cells and stop before date fields and page sections', () => {
  const sheet = templates.sheets.MS;
  const cell = sheet.cells.find((c) => c.r === 30 && c.c === 4);
  assert.equal(textWidth(cell, sheet, [4, 5, 6, 7], templates.styles, sheet.cols[3]), sheet.cols[3] + sheet.cols[4]);
  assert.equal(textWidth(cell, sheet, [4, 6, 7], templates.styles, sheet.cols[3]), sheet.cols[3]);
  const merged = sheet.cells.find((c) => c.r === 24 && c.c === 4);
  assert.equal(textWidth(merged, sheet, [4, 5, 6, 7], templates.styles, 100), 100);
});

test('legacy migration changes only exact source fields and preserves custom edits and class data', () => {
  const original = structuredClone(seed);
  for (const [key, [source]] of Object.entries(LEGACY_SCHOOL_TEXT)) original.school[key] = source;
  original.school.teacherName = 'મારો સુધારેલો શિક્ષક';
  const result = normalizeSchoolText(original);
  assert.equal(result.school.village, 'બમરોલી');
  assert.equal(result.school.teacherName, original.school.teacherName);
  assert.deepEqual(result.students, original.students);
  assert.deepEqual(result.marks, original.marks);
  assert.deepEqual(result.patrakB, original.patrakB);
  assert.equal(original.school.village, 'bmri[l)');
});
test('C print sections keep every student once per section, repeat headers and fit page height', () => {
  const pages = buildPrintPages(seed, 'results');
  for (let group = 1; group <= 4; group++) {
    const groupPages = pages.filter((p) => p.section === group);
    const all = groupPages.flatMap((p) => p.rows.filter((r) => r >= p.model.template.bodyRow));
    assert.equal(new Set(all).size, 53); assert.equal(all.length, 53);
    for (const p of groupPages) {
      assert.ok(p.cols.includes(2)); assert.ok(p.rows.includes(6));
      assert.ok(p.height * p.scale <= p.availableHeight);
      assert.ok(p.scale >= 0.9);
    }
  }
  assert.deepEqual(pages.filter((p) => p.firstStudent === 1).map((p) => p.cols.at(-1)), [10, 26, 42, 56]);
});
test('term marks print three complete assessment sections at readable sizes', () => {
  const pages = buildPrintPages(seed, 'term1');
  for (const name of ['A', 'Exam', 'Intr']) {
    const group = pages.filter((p) => p.model.template.name === name);
    assert.equal(group.reduce((sum, p) => sum + p.lastStudent - p.firstStudent + 1, 0), 53);
    assert.ok(group.every((p) => p.scale >= 0.8 && p.cols.includes(1) && p.cols.includes(2)));
  }
});
test('paired reports retain odd last student and omit removed students', () => {
  const pages = buildPrintPages(seed, 'marksheet', { selectedId: 'all' });
  assert.equal(pages.length, 27); assert.equal(pages.at(-1).model.right, undefined);
  assert.ok(pages.at(-1).model.hide({ c: 14 }));
  const changed = structuredClone(seed); changed.students[0].isRemoved = true;
  assert.equal(buildPrintPages(changed, 'progress', { selectedId: 'all' }).length, 26);
  changed.students = [];
  assert.equal(buildPrintPages(changed, 'progress').length, 0);
});
test('report binds current student, correct term maximum, dates and changed school data', () => {
  const state = structuredClone(seed); state.settings.showMarks = true;
  state.school.schoolName = 'નવી શાળા';
  const student = state.students[4], model = makeReportModel(state, 'MS', student, state.students[5]);
  const cell = (r, c) => model.template.cells.find((x) => x.r === r && x.c === c);
  assert.equal(model.value(cell(6, 5)), student.name);
  assert.equal(model.value(cell(7, 10)), student.rollNumber);
  assert.equal(model.value(cell(2, 3)), 'નવી શાળા');
  assert.equal(model.value(cell(10, 6)), 100);
  assert.equal(model.value(cell(18, 6)), 700);
  const cModel = makeTableModel(state, 'C');
  assert.equal(cModel.value(cModel.template.cells.find((x) => x.r === 4 && x.c === 8)), '5 - A');
  assert.ok(templates.navigation.every((s) => s.target.startsWith('#')));
});
