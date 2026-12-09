import { templates } from '../workbook/model.js';

export const ORIGINAL_ROUTES = { Button: 'home', Instr: 'instructions', School: 'school', Stu: 'students', A: 'quarterly', Exam: 'exam', Intr: 'selfStudy', 'B(1)': 'patrakB1', 'B(2)': 'patrakB2', 'C Title': 'cTitle', 'B Title': 'bTitle', 'Top 3': 'top3', C: 'results', Result: 'resultSummary', MS: 'marksheet', F: 'progress', MF: 'combined', 'MF (1)': 'combinedTerm' };
const shapes = [...templates.navigation].sort((a, b) => Math.abs(a.y - b.y) < 8 ? a.x - b.x : a.y - b.y);
const left = Math.min(...shapes.map((s) => s.x)), top = Math.min(...shapes.map((s) => s.y));
const width = Math.max(...shapes.map((s) => s.x + s.w)) - left, height = Math.max(...shapes.map((s) => s.y + s.h)) - top;

export default function HomeSheet({ state, onNavigate }) {
  return <section className="page home-page">
    <div className="page-heading home-heading"><div><h1>પરિણામ પત્રકોની સૂચિ</h1><p>{state.school.schoolName}</p></div><div className="year-chip"><span>શૈક્ષણિક વર્ષ</span><strong>{state.school.academicYear}</strong></div></div>
    <div className="index-paper"><div className="excel-index-board" style={{ aspectRatio: `${width} / ${height}` }}>
      {shapes.map((shape, i) => {
        const sheet = shape.target.replace(/^#/, '').split('!')[0].replaceAll("'", '');
        const id = ORIGINAL_ROUTES[sheet];
        return <button key={i} type="button" className="excel-index-button" onClick={() => onNavigate(id)} style={{ left: `${(shape.x - left) / width * 100}%`, top: `${(shape.y - top) / height * 100}%`, width: `${shape.w / width * 100}%`, height: `${shape.h / height * 100}%`, color: shape.color, backgroundColor: shape.fill || '#f4f5f8', backgroundImage: shape.image ? `url("${shape.image}")` : undefined, borderColor: shape.line, fontSize: `${shape.size * 4 / 3 / width * 100}cqw`, fontWeight: shape.bold ? 700 : 400 }}>{shape.text}</button>;
      })}
    </div></div>
    <div className="home-bottom"><span>{state.students.filter((s) => s.isRemoved !== true).length} વિદ્યાર્થીઓ · ધોરણ {state.school.grade} — {state.school.section}</span></div>
    <div className="extra-navigation"><button type="button" onClick={() => onNavigate('term1')}>પ્રથમ સત્રના બધા ગુણ</button><button type="button" onClick={() => onNavigate('term2')}>દ્વિતીય સત્રના બધા ગુણ</button><button type="button" onClick={() => onNavigate('rank')}>વર્ગની શ્રેણી</button></div>
  </section>;
}
