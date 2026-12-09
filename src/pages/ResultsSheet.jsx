import { SUBJECTS } from '../data/subjects.js';

function number(value) {
  return value === null || value === undefined ? '—' : Number.isInteger(value) ? value : value.toFixed(1);
}

function resultTone(status) {
  if (status === 'પાસ') return 'tone-pass';
  if (status === 'વર્ગ બઢતી') return 'tone-promotion';
  if (status === 'નાપાસ') return 'tone-fail';
  return 'tone-incomplete';
}

export default function ResultsSheet({ state, results, onModeChange }) {
  const annual = state.settings.resultMode === 'annual';
  const current = annual ? 'વાર્ષિક' : 'સત્રાંત';
  return (
    <section className="page">
      <div className="page-heading">
        <div><p className="sheet-kicker">RESULT · {current}</p><h1>વર્ગનું પરિણામ</h1><p>{annual ? 'બંને સત્રના કુલ ગુણ, ગ્રેડ અને વાર્ષિક પરિણામ.' : 'પ્રથમ સત્રના કુલ ગુણ અને ગ્રેડ.'}</p></div>
        <div className="mode-switch no-print" role="group" aria-label="પરિણામનો પ્રકાર">
          <button className={!annual ? 'selected' : ''} type="button" onClick={() => onModeChange('term')}>સત્રાંત</button>
          <button className={annual ? 'selected' : ''} type="button" onClick={() => onModeChange('annual')}>વાર્ષિક</button>
        </div>
      </div>
      <div className="result-summary no-print">
        <div><span>કુલ વિદ્યાર્થીઓ</span><strong>{results.length}</strong></div>
        <div><span>પરિણામ પૂર્ણ</span><strong>{results.filter((result) => result.complete).length}</strong></div>
        {annual && <>
          <div><span>પાસ</span><strong className="pass-text">{results.filter((result) => result.status === 'પાસ').length}</strong></div>
          <div><span>વર્ગ બઢતી</span><strong>{results.filter((result) => result.status === 'વર્ગ બઢતી').length}</strong></div>
          <div><span>નાપાસ</span><strong className="fail-text">{results.filter((result) => result.status === 'નાપાસ').length}</strong></div>
        </>}
      </div>
      <div className="grid-wrap sheet-panel result-grid">
        <table className="data-grid result-table">
          <thead>
            <tr>
              <th rowSpan="2">ક્રમ</th><th rowSpan="2">વિદ્યાર્થીનું નામ</th>
              {SUBJECTS.map((subject) => <th key={subject.id} rowSpan="2">{subject.label}<small> / {annual ? '૨૦૦' : '૧૦૦'}</small></th>)}
              <th rowSpan="2">પત્રક B<small> / ૨૦૦</small></th><th rowSpan="2">કુલ<small> / {annual ? '૧૨૦૦' : '૭૦૦'}</small></th>
              <th rowSpan="2">ટકા</th><th rowSpan="2">ગ્રેડ</th><th rowSpan="2">હાજર દિવસ</th><th rowSpan="2">પરિણામ</th>
            </tr>
            <tr />
          </thead>
          <tbody>
            {results.map((result) => (
              <tr key={result.studentId}>
                <td className="number-cell">{result.rollNumber}</td>
                <td className="student-name-cell">{result.studentName}</td>
                {SUBJECTS.map((subject) => {
                  const item = result.subjects.find((entry) => entry.id === subject.id);
                  return <td key={subject.id} className="score-display">{number(item?.score)} <small>{item?.grade || ''}</small></td>;
                })}
                <td className="score-display">{number(result.personalityScore)} <small>{result.personalityGrade}</small></td>
                <td className="total-cell">{number(result.total)}</td>
                <td>{result.percentage === null ? '—' : `${result.percentage.toFixed(1)}%`}</td>
                <td><span className={`grade-pill grade-${result.overallGrade || 'blank'}`}>{result.overallGrade || '—'}</span></td>
                <td>{number(result.attendanceDays)}</td>
                <td>{annual ? <span className={`status-pill ${resultTone(result.status)}`}>{result.status || '—'}</span> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!results.length && <div className="empty-state">વિદ્યાર્થી ઉમેર્યા પછી પરિણામ અહીં દેખાશે.</div>}
      </div>
      <div className="table-caption"><span>સંપૂર્ણ ગુણ દાખલ થયા પછી જ એકંદર ગ્રેડ અને પાસ/નાપાસ સ્થિતિ દેખાય છે.</span><span>પ્રકાર: {current}</span></div>
    </section>
  );
}
