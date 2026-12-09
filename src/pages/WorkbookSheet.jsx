import { useMemo, useState } from 'react';
import ExcelCanvas from '../components/ExcelCanvas.jsx';
import { PagePreview } from '../components/PrintPreview.jsx';
import { makeTableModel, simpleSheetModel, range, templates } from '../workbook/model.js';
import { pageGeometry } from '../workbook/printPlan.js';
import { SUBJECTS } from '../data/subjects.js';

const TITLES = { A: 'ત્રિમાસિક મૂલ્યાંકનના ગુણ', Exam: 'સત્રાંત પરીક્ષાના ગુણ', Intr: 'સ્વ-અધ્યયનના ગુણ', 'B(1)': 'વ્યક્તિત્વ વિકાસ — પ્રથમ સત્ર', 'B(2)': 'વ્યક્તિત્વ વિકાસ — દ્વિતીય સત્ર', C: 'પત્રક C — પરિણામ', Result: 'પરિણામ એકંદર', 'C Title': 'પત્રક C ટાઈટલ પેજ', 'B Title': 'પત્રક B ટાઈટલ પેજ', 'Top 3': 'પ્રથમ ત્રણ ક્રમાંક', Instr: 'જરૂરી સૂચનો' };
export default function WorkbookSheet({ state, source, onMarkChange, onScoreChange, onModeChange, onNavigate, onPrint }) {
  const [zoom, setZoom] = useState(0.9);
  const model = useMemo(() => {
    const table = templates.sheets[source].bodyRow;
    const model = table ? makeTableModel(state, source) : simpleSheetModel(state, source);
    if (['A', 'Exam', 'Intr'].includes(source) || source.startsWith('B(')) model.edit = (cell) => {
      const student = model.students[cell.r - model.template.bodyRow];
      if (!student) return null;
      if (source.startsWith('B(')) return cell.c >= 5 && cell.c <= 44 ? { label: `${student.name}, માપદંડ ${cell.c - 4}`, min: 0, max: 5, onCommit: (v) => onScoreChange(student.id, source === 'B(1)' ? 'term1' : 'term2', cell.c - 5, v) } : null;
      const start = source === 'Exam' ? 8 : 9;
      const term = cell.c >= start ? 'term2' : 'term1';
      const subject = SUBJECTS[cell.c >= start ? cell.c - start : cell.c - 3];
      if (!subject || cell.c < 3) return null;
      const field = { A: 'quarterly', Exam: 'exam', Intr: 'selfStudy' }[source];
      return { label: `${student.name}, ${subject.label}, ${term === 'term1' ? 'પ્રથમ' : 'દ્વિતીય'} સત્ર`, min: 0, max: source === 'Intr' ? 20 : 40, allowAbsent: source === 'Exam', onCommit: (v) => onMarkChange(student.id, term, subject.id, field, v) };
    };
    return model;
  }, [state, source, onMarkChange, onScoreChange]);
  const t = model.template;
  const cols = range(t.bounds[0], t.bounds[2]);
  const rows = range(t.bounds[1], t.bounds[3]);
  const staticPage = { model, cols, rows, title: TITLES[source], ...pageGeometry(model, rows, cols, true) };
  return <section className="page workbook-sheet">
    <div className="page-heading"><div><h1>{TITLES[source]}</h1></div><div className="heading-actions">{['C', 'Result', 'Top 3'].includes(source) && <select aria-label="પરિણામનો પ્રકાર" value={state.settings.resultMode} onChange={(e) => onModeChange(e.target.value)}><option value="term">સત્રાંત</option><option value="annual">વાર્ષિક</option></select>}<button className="primary-button" onClick={onPrint} type="button">પ્રિન્ટ પૂર્વદર્શન</button></div></div>
    {t.bodyRow ? <><div className="grid-toolbar"><span>{model.students.length} વિદ્યાર્થીઓ{source === 'Exam' ? ' · ગેરહાજર માટે AB લખો' : ''}</span>{source.startsWith('B(') && <div className="segmented"><button type="button" className={source === 'B(1)' ? 'selected' : ''} onClick={() => onNavigate('patrakB1')}>પ્રથમ સત્ર</button><button type="button" className={source === 'B(2)' ? 'selected' : ''} onClick={() => onNavigate('patrakB2')}>દ્વિતીય સત્ર</button></div>}<label>ઝૂમ <select value={zoom} onChange={(e) => setZoom(Number(e.target.value))}><option value={0.75}>75%</option><option value={0.9}>90%</option><option value={1}>100%</option><option value={1.2}>120%</option></select></label></div><div className="workbook-grid-viewport" tabIndex={0} aria-label="પત્રક; વધુ કોલમ માટે આડું સ્ક્રોલ કરો"><div style={{ zoom, width: cols.reduce((n, c) => n + t.cols[c - 1], 0) }}><div className="excel-sticky-header"><ExcelCanvas model={model} cols={cols} rows={range(t.bounds[1], t.bodyRow - 1)} showDrawings={false} /></div><ExcelCanvas model={model} cols={cols} rows={range(t.bodyRow, t.bounds[3])} showDrawings={false} /></div></div><div className="table-caption">વધુ કોલમ માટે આડું સ્ક્રોલ કરો. પ્રિન્ટ પૂર્વદર્શનમાં પત્રક વાંચી શકાય તેવા અલગ વિભાગોમાં દેખાશે.</div></> : <PagePreview page={staticPage} />}
  </section>;
}
