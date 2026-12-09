import { useMemo } from 'react';
import { activeStudents } from '../workbook/model.js';
import { reportPages } from '../workbook/printPlan.js';
import { PagePreview } from '../components/PrintPreview.jsx';

export default function StudentReport({ state, sheetId, selectedId, secondId, onSelect, onSecondSelect, onSettingsChange, onPrint }) {
  const students = activeStudents(state);
  const combined = sheetId === 'combined' || sheetId === 'combinedTerm';
  const selected = students.find((s) => s.id === selectedId) ?? students[0];
  const next = secondId === '' ? null : students.find((s) => s.id === secondId) ?? students[students.indexOf(selected) + 1];
  const pages = useMemo(() => reportPages(state, sheetId, { selectedId, secondId }), [state, sheetId, selectedId, secondId]);
  const title = { marksheet: 'ગુણપત્રક', progress: 'પ્રગતિ પત્રક — પત્રક F', combined: 'માર્કશીટ અને પત્રક F', combinedTerm: 'પ્રથમ સત્રાંત માર્કશીટ અને પત્રક F' }[sheetId];
  return <section className="page report-view">
    <div className="page-heading"><div><h1>{title}</h1><p>{combined ? 'એક વિદ્યાર્થીનું પૂર્ણ પત્રક' : 'એક A4 પાનાં પર બે પત્રકો'}</p></div><button type="button" className="primary-button" onClick={onPrint}>પ્રિન્ટ પૂર્વદર્શન · {pages.length} પાનાં</button></div>
    <div className="report-controls sheet-panel">
      <label>{combined ? 'વિદ્યાર્થી' : 'ડાબું પત્રક'}<select value={selectedId === 'all' ? 'all' : selected?.id ?? ''} onChange={(e) => onSelect(e.target.value)}><option value="all">બધા વિદ્યાર્થીઓ</option>{students.map((s) => <option key={s.id} value={s.id}>{s.rollNumber}. {s.name}</option>)}</select></label>
      {!combined && selectedId !== 'all' && <label>જમણું પત્રક<select value={next?.id ?? ''} onChange={(e) => onSecondSelect(e.target.value)}><option value="">ખાલી રાખો</option>{students.map((s) => <option key={s.id} value={s.id}>{s.rollNumber}. {s.name}</option>)}</select></label>}
      {sheetId !== 'progress' && <><label>પરિણામ<select value={sheetId === 'combinedTerm' ? 'term' : state.settings.resultMode} disabled={sheetId === 'combinedTerm'} onChange={(e) => onSettingsChange('resultMode', e.target.value)}><option value="term">સત્રાંત</option><option value="annual">વાર્ષિક</option></select></label><label>વેકેશન બાદ શાળા શરૂ થવાની તારીખ<input type="date" value={state.settings.reopenDate ?? ''} onChange={(e) => onSettingsChange('reopenDate', e.target.value)} /></label><label className="check-label"><input type="checkbox" checked={state.settings.showMarks ?? false} onChange={(e) => onSettingsChange('showMarks', e.target.checked)} />મેળવેલ ગુણ બતાવો</label></>}
    </div>
    {pages.length ? <><div className="paper-view-label">{selectedId === 'all' ? `કુલ ${pages.length} પાનાં તૈયાર · નીચે પ્રથમ પાનું · બધાં પાનાં પ્રિન્ટ પૂર્વદર્શનમાં જુઓ` : 'A4 પ્રિન્ટ પાનું'}</div><PagePreview page={pages[0]} total={pages.length} /></> : <div className="empty-state">પહેલાં વિદ્યાર્થી ઉમેરો.</div>}
  </section>;
}
