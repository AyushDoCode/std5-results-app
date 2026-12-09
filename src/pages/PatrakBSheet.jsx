import EditableCell from '../components/EditableCell.jsx';
import { PATRakB_CATEGORIES, PATRakB_INDICATORS } from '../data/patrakBIndicators.js';

function total(ratings) {
  const entered = ratings.filter((value) => typeof value === 'number' && Number.isFinite(value));
  return entered.length ? entered.reduce((sum, value) => sum + value, 0) : null;
}

export default function PatrakBSheet({ state, term, onScoreChange }) {
  const termNumber = term === 'term1' ? 1 : 2;
  const students = state.students.filter((student) => student.isRemoved !== true);

  return (
    <section className="page">
      <div className="page-heading">
        <div><p className="sheet-kicker">PATRAK B · સત્ર {termNumber}</p><h1>વ્યક્તિત્વ વિકાસ પત્રક</h1><p>દરેક માપદંડને ૦ થી ૫ ગુણ આપો. કુલ ગુણ ૨૦૦માંથી ગણાશે.</p></div>
        <div className="sheet-badge">માપદંડ <b>૪૦</b></div>
      </div>
      <div className="table-tools">
        <div className="inline-note"><span className="yellow-swatch" /> વિદ્યાર્થીની પંક્તિમાં માપદંડ મુજબ ગુણ દાખલ કરો.</div>
        <div className="category-key">{PATRakB_CATEGORIES.map((category) => <span key={category.start}>{category.label}</span>)}</div>
      </div>
      <div className="grid-wrap sheet-panel patrak-grid">
        <table className="data-grid patrak-table">
          <thead>
            <tr>
              <th className="sticky-col sticky-roll" rowSpan="2">ક્રમ</th>
              <th className="sticky-col sticky-name" rowSpan="2">વિદ્યાર્થીનું નામ</th>
              {PATRakB_CATEGORIES.map((category) => <th key={category.start} colSpan={category.end - category.start + 1} className="subject-group">{category.label}</th>)}
              <th className="total-head" rowSpan="2">કુલ<br /><small>૨૦૦માંથી</small></th>
            </tr>
            <tr>
              {PATRakB_INDICATORS.map((indicator, index) => (
                <th className="vertical-head" title={indicator} key={index}>
                  <span>{String(index + 1).padStart(2, '0')} · {indicator}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students.map((student) => {
              const ratings = state.patrakB?.[student.id]?.[term] ?? Array(40).fill(null);
              const score = total(ratings);
              return (
                <tr key={student.id}>
                  <td className="sticky-col sticky-roll number-cell">{student.rollNumber}</td>
                  <td className="sticky-col sticky-name student-name-cell">{student.name}</td>
                  {PATRakB_INDICATORS.map((indicator, index) => (
                    <td key={index}>
                      <EditableCell
                        value={ratings[index] ?? ''}
                        label={`${student.name}, માપદંડ ${index + 1}: ${indicator}`}
                        max={5}
                        min={0}
                        onCommit={(value) => onScoreChange(student.id, term, index, value)}
                      />
                    </td>
                  ))}
                  <td className="total-cell">{score === null ? '—' : score}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="table-caption"><span>દરેક માપદંડ માટેનો મૂળ ગુજરાતી લખાણ હેડર પર મૂકતાં દેખાશે.</span><span>વિદ્યાર્થીઓ: {students.length}</span></div>
    </section>
  );
}
