import { useState } from 'react';
import EditableCell from '../components/EditableCell.jsx';
import { MARK_FIELDS, SUBJECTS } from '../data/subjects.js';
import { PATRakB_CATEGORIES, PATRakB_INDICATORS } from '../data/patrakBIndicators.js';

const groups = PATRakB_CATEGORIES.flatMap((g) => {
  const count = Math.ceil((g.end - g.start + 1) / 7);
  return Array.from({ length: count }, (_, i) => ({ start: g.start + i * 7, end: Math.min(g.end, g.start + i * 7 + 6), label: `${g.label}${count > 1 ? ` (${i + 1}/${count})` : ''}` }));
});

export default function MarksEntry({ state, term: fixedTerm, assessment: fixedAssessment, personality = false, onMarkChange, onScoreChange, onPrint }) {
  const [chosenTerm, setTerm] = useState('term1');
  const [assessment, setAssessment] = useState(fixedAssessment || 'quarterly');
  const [groupIndex, setGroupIndex] = useState(0);
  const [query, setQuery] = useState('');
  const [studentId, setStudentId] = useState('');
  const term = fixedTerm || chosenTerm;
  const field = MARK_FIELDS.find((f) => f.id === (fixedAssessment || assessment));
  const group = groups[groupIndex];
  const columns = personality
    ? PATRakB_INDICATORS.map((label, index) => ({ id: index, label, max: 5 })).slice(group.start, group.end + 1)
    : SUBJECTS.map((s) => ({ ...s, max: field.max, allowAbsent: field.allowAbsent }));
  const students = state.students.filter((s) => !s.isRemoved && `${s.rollNumber} ${s.name}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const selectedIndex = Math.max(0, students.findIndex((s) => s.id === studentId));
  const selected = students[selectedIndex];
  const title = personality ? `પત્રક B · ${term === 'term1' ? 'પ્રથમ સત્ર' : 'દ્વિતીય સત્ર'}` : fixedAssessment ? field.label : `${term === 'term1' ? 'પ્રથમ' : 'દ્વિતીય'} સત્રના ગુણ`;
  function input(student, column) {
    const value = personality ? state.patrakB[student.id]?.[term]?.[column.id] : state.marks[student.id]?.[term]?.[column.id]?.[field.id];
    return <EditableCell key={`${student.id}:${term}:${column.id}:${personality ? 'rating' : field.id}`} value={value ?? ''} min={0} max={column.max} allowAbsent={column.allowAbsent} label={`${student.name}, ${column.label}${personality ? '' : `, ${field.label}`}`} onCommit={(v) => personality ? onScoreChange(student.id, term, column.id, v) : onMarkChange(student.id, term, column.id, field.id, v)} />;
  }
  return <section className="page marks-entry">
    <div className="page-heading"><h1>{title}</h1><button type="button" className="primary-button" onClick={onPrint}>પ્રિન્ટ પૂર્વદર્શન</button></div>
    <div className="entry-controls">
      {!fixedTerm && <label>સત્ર<select value={term} onChange={(e) => setTerm(e.target.value)}><option value="term1">પ્રથમ સત્ર</option><option value="term2">દ્વિતીય સત્ર</option></select></label>}
      {!personality && !fixedAssessment && <label>મૂલ્યાંકન<select value={assessment} onChange={(e) => setAssessment(e.target.value)}>{MARK_FIELDS.map((f) => <option key={f.id} value={f.id}>{f.label} · {f.max} ગુણ</option>)}</select></label>}
      {personality && <label>વિભાગ<select value={groupIndex} onChange={(e) => setGroupIndex(Number(e.target.value))}>{groups.map((g, i) => <option key={g.start} value={i}>{g.label}</option>)}</select></label>}
      <label className="entry-search">વિદ્યાર્થી શોધો<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="નામ અથવા ક્રમ" /></label>
      {field?.allowAbsent && !personality && <span className="entry-hint">ગેરહાજર: AB</span>}
    </div>
    {students.length ? <>
      <div className="entry-desktop entry-scroll" tabIndex={0} aria-label="વિદ્યાર્થીઓના ગુણ">
        <table className={`entry-table ${personality ? 'entry-ratings' : ''}`}><thead><tr><th className="entry-roll">ક્રમ</th><th className="entry-name">વિદ્યાર્થીનું નામ</th>{columns.map((c) => <th key={c.id}>{personality && <b>{Number(c.id) + 1}. </b>}{c.label}<small>/{c.max}</small></th>)}</tr></thead>
          <tbody>{students.map((s) => <tr key={s.id}><td className="entry-roll">{s.rollNumber}</td><th scope="row" className="entry-name">{s.name}</th>{columns.map((c) => <td key={c.id}>{input(s, c)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className="entry-mobile">
        <div className="student-entry-card">
          <label className="entry-student-picker">વિદ્યાર્થી<select value={selected.id} onChange={(e) => setStudentId(e.target.value)}>{students.map((s) => <option key={s.id} value={s.id}>{s.rollNumber}. {s.name}</option>)}</select></label>
          <div className="entry-student-heading"><span>{selected.rollNumber}</span><strong>{selected.name}</strong></div>
          <div className="student-mark-fields">{columns.map((c) => <label key={c.id}><span>{personality && `${Number(c.id) + 1}. `}{c.label}<small>/{c.max}</small></span>{input(selected, c)}</label>)}</div>
          <div className="student-stepper"><button type="button" disabled={selectedIndex === 0} onClick={() => setStudentId(students[selectedIndex - 1].id)}>← અગાઉના</button><span>{selectedIndex + 1} / {students.length}</span><button type="button" disabled={selectedIndex === students.length - 1} onClick={() => setStudentId(students[selectedIndex + 1].id)}>આગળના →</button></div>
        </div>
      </div>
    </> : <p className="empty-state">કોઈ વિદ્યાર્થી મળ્યો નથી.</p>}
  </section>;
}
