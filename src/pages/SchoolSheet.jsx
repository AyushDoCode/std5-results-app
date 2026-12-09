import EditableCell from '../components/EditableCell.jsx';

const FIELDS = [
  { id: 'schoolName', label: 'શાળાનું નામ', wide: true },
  { id: 'diseCode', label: 'શાળાનો DISE કોડ' },
  { id: 'grade', label: 'ધોરણ' },
  { id: 'section', label: 'વર્ગ' },
  { id: 'registerCount', label: 'રજીસ્ટર સંખ્યા', type: 'number' },
  { id: 'village', label: 'ગામનું નામ' },
  { id: 'taluka', label: 'તાલુકો' },
  { id: 'district', label: 'જિલ્લો' },
  { id: 'payCenterName', label: 'પે સેન્ટરનું નામ' },
  { id: 'crc', label: 'સી.આર.સી' },
  { id: 'academicYear', label: 'શૈક્ષણિક વર્ષ' },
  { id: 'teacherName', label: 'વર્ગ શિક્ષકનું નામ', wide: true },
  { id: 'annualResultDate', label: 'વાર્ષિક પરિણામની તારીખ', type: 'date' },
  { id: 'workingDays', label: 'વર્ષના કુલ કાર્યદિવસ', type: 'number' },
];

export default function SchoolSheet({ school, onChange }) {
  return (
    <section className="page">
      <div className="page-heading">
        <div><h1>શાળાની માહિતી</h1></div>
      </div>
      <div className="school-form sheet-panel">
        {FIELDS.map((field) => (
          <label key={field.id} className={`form-field ${field.wide ? 'field-wide' : ''}`}>
            <span>{field.label}</span>
            <EditableCell
              value={school[field.id] ?? ''}
              label={field.label}
              type={field.type ?? 'text'}
              onCommit={(value) => onChange(field.id, value)}
            />
          </label>
        ))}
      </div>
    </section>
  );
}
