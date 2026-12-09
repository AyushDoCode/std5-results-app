import { useEffect, useRef } from 'react';

export const SHEETS = [
  { id: 'home', label: 'મુખ્ય પાનું', english: 'Index' },
  { id: 'school', label: 'શાળાની માહિતી', english: 'School' },
  { id: 'students', label: 'વિદ્યાર્થીઓ', english: 'Stu' },
  { id: 'instructions', label: 'સૂચનો', english: 'Instr' },
  { id: 'quarterly', label: 'ત્રિમાસિક ગુણ', english: 'A' },
  { id: 'exam', label: 'સત્રાંત કસોટી', english: 'Exam' },
  { id: 'selfStudy', label: 'સ્વ-અધ્યયન', english: 'Intr' },
  { id: 'term1', label: 'પ્રથમ સત્ર', english: 'A · Exam · Intr' },
  { id: 'term2', label: 'બીજું સત્ર', english: 'A · Exam · Intr' },
  { id: 'patrakB1', label: 'પત્રક B · પ્રથમ', english: 'B(1)' },
  { id: 'patrakB2', label: 'પત્રક B · દ્વિતીય', english: 'B(2)' },
  { id: 'results', label: 'પરિણામ', english: 'C · Result' },
  { id: 'rank', label: 'શ્રેણી', english: 'Rank' },
  { id: 'top3', label: 'ટોપ ૩', english: 'Top 3' },
  { id: 'marksheet', label: 'ગુણપત્રક', english: 'MS' },
  { id: 'progress', label: 'પ્રગતિપત્રક', english: 'F' },
  { id: 'combined', label: 'માર્કશીટ + F', english: 'MF' },
  { id: 'combinedTerm', label: 'પ્રથમ સત્ર માર્કશીટ + F', english: 'MF (1)' },
  { id: 'resultSummary', label: 'પરિણામ એકંદર', english: 'Result' },
  { id: 'cTitle', label: 'પત્રક C ટાઈટલ', english: 'C Title' },
  { id: 'bTitle', label: 'પત્રક B ટાઈટલ', english: 'B Title' },
];

const SAVE_LABELS = {
  loading: 'માહિતી ખૂલે છે…',
  saved: 'સાચવાયું',
  pending: 'ફેરફાર સાચવાય છે…',
  saving: 'સાચવી રહ્યા છીએ…',
  error: 'સાચવણીમાં સમસ્યા',
};

export default function WorkbookShell({
  school,
  activeSheet,
  onNavigate,
  saveStatus,
  onBackup,
  onRestore,
  onPrint,
  children,
}) {
  const fileInput = useRef(null);
  const tabs = useRef(null);
  const active = SHEETS.find((sheet) => sheet.id === activeSheet) ?? SHEETS[0];
  useEffect(() => {
    const bar = tabs.current, tab = bar?.querySelector('[aria-current="page"]');
    if (!tab) return;
    if (tab.offsetLeft < bar.scrollLeft || tab.offsetLeft + tab.offsetWidth > bar.scrollLeft + bar.clientWidth) {
      bar.scrollTo({ left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2 });
    }
  }, [activeSheet]);

  return (
    <div className="app-shell">
      <header className="workbook-header no-print">
        <div className="brand-mark" aria-hidden="true">૫</div>
        <div className="brand-copy">
          <div className="brand-title">ધોરણ {school?.grade || '૫'} · શાળાકીય પરિણામ</div>
          <div className="brand-school">{school?.schoolName || 'શાળાની માહિતી ભરો'} <span>{school?.academicYear || '૨૦૨૬–૨૭'}</span></div>
        </div>
        <div className={`save-indicator ${saveStatus === 'error' ? 'save-error' : ''}`} role="status">
          <span className="save-dot" />
          {SAVE_LABELS[saveStatus] ?? SAVE_LABELS.saved}
        </div>
        <div className="header-actions">
          <button className="quiet-button" onClick={onBackup} type="button">બેકઅપ</button>
          <button className="quiet-button" onClick={() => fileInput.current?.click()} type="button">રીસ્ટોર</button>
          <input
            ref={fileInput}
            className="visually-hidden"
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onRestore(file);
              event.target.value = '';
            }}
          />
          <button className="print-button" onClick={onPrint} type="button">પ્રિન્ટ પૂર્વદર્શન</button>
        </div>
      </header>



      <div className="sheet-ribbon no-print">
        <a href="#/home" className="back-home" onClick={() => onNavigate('home')} aria-label="મુખ્ય પાનાં પર પાછા જાઓ">
          <span aria-hidden="true">←</span> મુખ્ય પાનાં પર પાછા
        </a>
        <div className="ribbon-divider" />
        <span className="ribbon-active">{active.label}</span>
      </div>

      <main className="workspace">{children}</main>
      <nav ref={tabs} className="sheet-tabs no-print" aria-label="પત્રકો">
        {SHEETS.map((sheet) => (
          <a
            key={sheet.id}
            href={`#/${sheet.id}`}
            className={`sheet-tab ${activeSheet === sheet.id ? 'active' : ''}`}
            aria-current={activeSheet === sheet.id ? 'page' : undefined}
            onClick={() => onNavigate(sheet.id)}
          >
            <span>{sheet.label}</span>
            <small>{sheet.english}</small>
          </a>
        ))}
      </nav>
    </div>
  );
}
