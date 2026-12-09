import { SUBJECTS } from '../data/subjects.js';

export default function RankSheet({ state, results }) {
  const annual = state.settings.resultMode === 'annual';
  return (
    <section className="page">
      <div className="page-heading">
        <div><p className="sheet-kicker">RANK · {annual ? 'વાર્ષિક' : 'સત્રાંત'}</p><h1>વિદ્યાર્થી શ્રેણી</h1><p>સમાન ગુણ મેળવનાર વિદ્યાર્થીઓને સમાન ક્રમાંક મળે છે.</p></div>
        <div className="sheet-badge">ક્રમ <b>ઉતરતા ગુણ મુજબ</b></div>
      </div>
      <div className="grid-wrap sheet-panel rank-grid">
        <table className="data-grid rank-table">
          <thead>
            <tr><th rowSpan="2">એકંદર ક્રમ</th><th rowSpan="2">વિદ્યાર્થીનું નામ</th><th rowSpan="2">કુલ ગુણ</th><th rowSpan="2">ગ્રેડ</th>{SUBJECTS.map((subject) => <th key={subject.id} colSpan="2">{subject.label}</th>)}</tr>
            <tr>{SUBJECTS.flatMap((subject) => [<th key={`${subject.id}-rank`}>ક્રમ</th>, <th key={`${subject.id}-score`}>ગુણ</th>])}</tr>
          </thead>
          <tbody>
            {results.map((result) => (
              <tr key={result.studentId}>
                <td className="number-cell">{result.rank ?? '—'}</td><td className="student-name-cell">{result.studentName}</td>
                <td className="total-cell">{result.total === null ? '—' : result.total}</td><td><span className={`grade-pill grade-${result.overallGrade || 'blank'}`}>{result.overallGrade || '—'}</span></td>
                {SUBJECTS.flatMap((subject) => {
                  const item = result.subjects.find((entry) => entry.id === subject.id);
                  return [<td className="number-cell" key={`${subject.id}-rank`}>{result.subjectRanks[subject.id] ?? '—'}</td>, <td key={`${subject.id}-score`}>{item?.score ?? '—'}</td>];
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-caption"><span>સત્ર પસંદગી પરિણામ પાનાં પરથી બદલો.</span><span>{annual ? 'વાર્ષિક' : 'સત્રાંત'}</span></div>
    </section>
  );
}
