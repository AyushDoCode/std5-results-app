import { SUBJECTS } from '../data/subjects.js';

function winners(results, subjectId) {
  const ranked = subjectId === 'overall'
    ? results.filter((result) => result.rank !== null).map((result) => ({ result, rank: result.rank, score: result.total, grade: result.overallGrade }))
    : results.map((result) => {
      const subject = result.subjects.find((item) => item.id === subjectId);
      return { result, rank: result.subjectRanks[subjectId], score: subject?.score, grade: subject?.grade };
    }).filter((entry) => entry.rank !== null);
  return ranked.filter((entry) => entry.rank <= 3);
}

export default function TopThreeSheet({ state, results }) {
  const categories = [{ id: 'overall', label: 'એકંદર' }, ...SUBJECTS];
  return (
    <section className="page">
      <div className="page-heading">
        <div><p className="sheet-kicker">TOP 3 · {state.settings.resultMode === 'annual' ? 'વાર્ષિક' : 'સત્રાંત'}</p><h1>પ્રથમ ત્રણ ક્રમાંક</h1><p>એકંદર અને દરેક વિષયમાં સર્વોચ્ચ ગુણ મેળવનાર વિદ્યાર્થી.</p></div>
        <div className="sheet-badge">સમાન ગુણ <b>સમાન ક્રમ</b></div>
      </div>
      <div className="top-three-list">
        {categories.map((category) => {
          const list = winners(results, category.id);
          return (
            <section className="podium-section sheet-panel" key={category.id}>
              <div className="podium-heading"><span className="podium-tick" /> <h2>{category.label}</h2><small>{list.length} વિદ્યાર્થી{list.length === 1 ? '' : 'ઓ'}</small></div>
              <div className="podium-rows">
                {list.map(({ result, rank, score, grade }) => (
                  <div className={`podium-row podium-${rank}`} key={result.studentId}>
                    <span className="podium-rank">{rank}</span>
                    <span className="podium-name">{result.studentName}</span>
                    <span className="podium-score">{score ?? '—'} ગુણ</span>
                    <span className={`grade-pill grade-${grade || 'blank'}`}>{grade || '—'}</span>
                    {category.id === 'overall' && <span className="podium-percent">{result.percentage === null ? '—' : `${result.percentage.toFixed(1)}%`}</span>}
                  </div>
                ))}
                {!list.length && <div className="empty-inline">સંપૂર્ણ ગુણ દાખલ થયા પછી ક્રમ દેખાશે.</div>}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
