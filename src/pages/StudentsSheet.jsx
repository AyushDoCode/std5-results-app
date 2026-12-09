import { useMemo, useState } from 'react';
import EditableCell from '../components/EditableCell.jsx';

const COLUMNS = [
  { id: 'rollNumber', label: 'ક્રમ', type: 'number', width: 'narrow' },
  { id: 'name', label: 'વિદ્યાર્થીનું નામ', width: 'name' },
  { id: 'grNumber', label: 'જી.આર. નં.', width: 'short' },
  { id: 'birthDate', label: 'જન્મ તારીખ', type: 'date', width: 'date' },
  { id: 'gender', label: 'કુમાર / કન્યા', width: 'short' },
  { id: 'caste', label: 'જ્ઞાતિ', width: 'short' },
  { id: 'motherName', label: 'માતાનું નામ', width: 'name' },
  { id: 'aadhaarDaisNumber', label: 'આધાર-ડાયસ નંબર', width: 'short' },
  { id: 'address', label: 'રહેઠાણ / સરનામું', width: 'address' },
  { id: 'attendanceDays', label: 'હાજર દિવસ', type: 'number', width: 'short' },
  { id: 'aadhaarNumber', label: 'આધારકાર્ડ નંબર', width: 'short' },
  { id: 'penNumber', label: 'PEN નંબર', width: 'short' },
];

export default function StudentsSheet({ students, onUpdate, onAdd }) {
  const [query, setQuery] = useState('');
  const [showRemoved, setShowRemoved] = useState(false);
  const visibleStudents = useMemo(() => students.filter((student) => {
    if (!showRemoved && student.isRemoved === true) return false;
    const search = query.trim().toLocaleLowerCase();
    return !search || `${student.name} ${student.grNumber} ${student.rollNumber}`.toLocaleLowerCase().includes(search);
  }), [students, query, showRemoved]);
  const activeCount = students.filter((student) => student.isRemoved !== true).length;

  return (
    <section className="page">
      <div className="page-heading">
        <div><p className="sheet-kicker">STUDENTS · ૧૦૦ સુધી</p><h1>વિદ્યાર્થીઓની યાદી</h1><p>નામ, ઓળખ અને હાજરીની વિગતો સુધારો.</p></div>
        <div className="heading-actions">
          <span className="sheet-badge">સક્રિય <b>{activeCount} / 100</b></span>
          <button className="primary-button" type="button" onClick={onAdd} disabled={students.length >= 100}>＋ વિદ્યાર્થી ઉમેરો</button>
        </div>
      </div>
      <div className="table-tools no-print">
        <label className="search-box"><span>શોધો</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="નામ અથવા જી.આર. નંબર" /></label>
        <label className="check-label"><input type="checkbox" checked={showRemoved} onChange={(event) => setShowRemoved(event.target.checked)} /> નામ કમી થયેલા પણ બતાવો</label>
      </div>
      <div className="grid-wrap roster-grid sheet-panel">
        <table className="data-grid roster-table">
          <thead>
            <tr>{COLUMNS.map((column) => <th key={column.id} className={`col-${column.width}`}>{column.label}</th>)}<th>વિકલાંગ?</th><th>સ્થિતિ</th></tr>
          </thead>
          <tbody>
            {visibleStudents.map((student) => (
              <tr key={student.id} className={student.isRemoved === true ? 'row-removed' : ''}>
                {COLUMNS.map((column) => (
                  <td key={column.id} className={`col-${column.width}`}>
                    {column.id === 'rollNumber' ? (
                      <span className="roll-display" aria-label={`${column.label} ${student.rollNumber}`}>{student.rollNumber}</span>
                    ) : (
                      <EditableCell
                        value={student[column.id] ?? ''}
                        label={`${column.label}: ${student.name || `ક્રમ ${student.rollNumber}`}`}
                        type={column.type ?? 'text'}
                        onCommit={(value) => onUpdate(student.id, column.id, value)}
                      />
                    )}
                  </td>
                ))}
                <td className="select-cell">
                  <select aria-label={`વિકલાંગતા: ${student.name || student.rollNumber}`} value={student.isDisabled === true ? 'yes' : student.isDisabled === false ? 'no' : ''} onChange={(event) => onUpdate(student.id, 'isDisabled', event.target.value === '' ? null : event.target.value === 'yes')}>
                    <option value="">—</option><option value="yes">હા</option><option value="no">ના</option>
                  </select>
                </td>
                <td className="action-cell"><button type="button" className="text-action" onClick={() => onUpdate(student.id, 'isRemoved', student.isRemoved !== true)}>{student.isRemoved === true ? 'પુનઃ ઉમેરો' : 'નામ કમી'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visibleStudents.length && <div className="empty-state">આ શોધ માટે કોઈ વિદ્યાર્થી મળ્યો નથી.</div>}
      </div>
      <div className="table-caption"><span>પીળા સેલમાં ફેરફાર કરો; સેલમાંથી બહાર નીકળતાં ફેરફાર સાચવાશે.</span><span>દાખલા: {visibleStudents.length}</span></div>
    </section>
  );
}
