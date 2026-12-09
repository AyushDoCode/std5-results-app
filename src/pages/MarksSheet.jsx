import EditableCell from '../components/EditableCell.jsx';
import { calculateStudentResult } from '../../server/calculations.js';
import { MARK_FIELDS, SUBJECTS } from '../data/subjects.js';

function enteredScore(student, term, subjectId, state) {
  const detail = calculateStudentResult(state, student.id, term === 'term1' ? 'term' : 'annual').subjects.find((subject) => subject.id === subjectId);
  if (term === 'term1') return detail?.term1.score;
  const termMarks = state.marks?.[student.id]?.term2?.[subjectId] ?? {};
  const values = [termMarks.quarterly, termMarks.exam, termMarks.selfStudy];
  const present = values.filter((value) => value === 'AB' || (typeof value === 'number' && Number.isFinite(value)));
  if (!present.length) return null;
  return present.reduce((sum, value) => sum + (value === 'AB' ? 0 : value), 0);
}

export default function MarksSheet({ state, term, onMarkChange }) {
  const termNumber = term === 'term1' ? 1 : 2;
  const students = state.students.filter((student) => student.isRemoved !== true);

  return (
    <section className="page">
      <div className="page-heading">
        <div><p className="sheet-kicker">MARKS · સત્ર {termNumber}</p><h1>સત્ર {termNumber} ના ગુણ</h1><p>ત્રિમાસિક, સત્રાંત કસોટી અને સ્વ-અધ્યયનના ગુણ દાખલ કરો.</p></div>
        <div className="score-legend"><span>ત્રિમાસિક <b>૪૦</b></span><span>કસોટી <b>૪૦</b></span><span>સ્વ-અધ્યયન <b>૨૦</b></span></div>
      </div>
      <div className="table-tools">
        <div className="inline-note"><span className="yellow-swatch" /> ગુણના પીળા સેલ સંપાદિત કરો. ગેરહાજર માટે Exam સેલમાં <b>AB</b> લખો.</div>
        <div className="sheet-badge">શીટ <b>{term === 'term1' ? 'A · Exam · Intr' : 'A · Exam · Intr'}</b></div>
      </div>
      <div className="grid-wrap sheet-panel marks-grid">
        <table className="data-grid marks-table">
          <thead>
            <tr>
              <th className="sticky-col sticky-roll" rowSpan="2">ક્રમ</th>
              <th className="sticky-col sticky-name" rowSpan="2">વિદ્યાર્થીનું નામ</th>
              {SUBJECTS.map((subject) => <th className="subject-group" key={subject.id} colSpan="3">{subject.label}</th>)}
              <th className="total-head" rowSpan="2">કુલ<br /><small>૫૦૦માંથી</small></th>
            </tr>
            <tr>{SUBJECTS.flatMap((subject) => MARK_FIELDS.map((field) => <th key={`${subject.id}-${field.id}`} className="component-head">{field.label}<small>/{field.max}</small></th>))}</tr>
          </thead>
          <tbody>
            {students.map((student) => {
              const scores = SUBJECTS.map((subject) => enteredScore(student, term, subject.id, state));
              const rowTotal = scores.every((score) => score === null) ? null : scores.reduce((sum, score) => sum + (score ?? 0), 0);
              return (
                <tr key={student.id}>
                  <td className="sticky-col sticky-roll number-cell">{student.rollNumber}</td>
                  <td className="sticky-col sticky-name student-name-cell">{student.name}</td>
                  {SUBJECTS.flatMap((subject) => MARK_FIELDS.map((field) => {
                    const value = state.marks?.[student.id]?.[term]?.[subject.id]?.[field.id] ?? null;
                    return (
                      <td key={`${subject.id}-${field.id}`}>
                        <EditableCell
                          value={value ?? ''}
                          label={`${student.name}, ${subject.label}, ${field.label}`}
                          max={field.max}
                          min={0}
                          allowAbsent={field.allowAbsent}
                          onCommit={(next) => onMarkChange(student.id, term, subject.id, field.id, next)}
                        />
                      </td>
                    );
                  }))}
                  <td className="total-cell">{rowTotal === null ? '—' : rowTotal}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!students.length && <div className="empty-state">પ્રથમ વિદ્યાર્થી ઉમેરો, પછી ગુણ દાખલ કરો.</div>}
      </div>
      <div className="table-caption"><span>AB ગણતરીમાં ૦ ગણાય છે; સેલમાં AB દેખાશે.</span><span>વિદ્યાર્થીઓ: {students.length}</span></div>
    </section>
  );
}
