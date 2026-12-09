import { useCallback, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { calculateClassResults } from '../server/calculations.js';
import WorkbookShell, { SHEETS } from './components/WorkbookShell.jsx';
import { SUBJECTS } from './data/subjects.js';
import HomeSheet from './pages/HomeSheet.jsx';
import SchoolSheet from './pages/SchoolSheet.jsx';
import StudentsSheet from './pages/StudentsSheet.jsx';
import MarksEntry from './pages/MarksEntry.jsx';
import RankSheet from './pages/RankSheet.jsx';
import StudentReport from './pages/StudentReport.jsx';
import WorkbookSheet from './pages/WorkbookSheet.jsx';
import PrintPreview from './components/PrintPreview.jsx';
import { buildPrintPages, SHEET_SOURCE } from './workbook/printPlan.js';

function sheetFromHash() {
  const id = window.location.hash.replace(/^#\/?/, '');
  return SHEETS.some((sheet) => sheet.id === id) ? id : 'home';
}

function emptyStudent(rollNumber) {
  return {
    id: crypto.randomUUID(),
    rollNumber,
    name: '',
    grNumber: '',
    birthDate: '',
    gender: '',
    caste: '',
    motherName: '',
    aadhaarDaisNumber: '',
    address: '',
    attendanceDays: null,
    aadhaarNumber: '',
    penNumber: '',
    isDisabled: null,
    isRemoved: false,
  };
}

function emptyMarks() {
  return Object.fromEntries(['term1', 'term2'].map((term) => [
    term,
    Object.fromEntries(SUBJECTS.map(({ id }) => [id, { quarterly: null, exam: null, selfStudy: null }])),
  ]));
}

export default function App() {
  const [data, setData] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [activeSheet, setActiveSheet] = useState(sheetFromHash);
  const [saveStatus, setSaveStatus] = useState('loading');
  const [notice, setNotice] = useState('');
  const [reportStudentId, setReportStudentId] = useState(null);
  const [reportSecondId, setReportSecondId] = useState(null);
  const [printOpen, setPrintOpen] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;
    setNotice('');
    setSaveStatus('loading');
    fetch('/api/state')
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || 'માહિતી ખૂલી શકી નહીં.');
        if (mounted) {
          setData(body);
          setReportStudentId(body.students.find((student) => student.isRemoved !== true)?.id ?? '');
          setLoaded(true);
          setSaveStatus('saved');
        }
      })
      .catch((error) => {
        if (mounted) {
          setNotice(error.message);
          setSaveStatus('error');
          setLoaded(true);
        }
      });
    const onHashChange = () => setActiveSheet(sheetFromHash());
    window.addEventListener('hashchange', onHashChange);
    if (!window.location.hash) window.location.hash = '#/home';
    return () => {
      mounted = false;
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (!loaded || !data) return undefined;
    setSaveStatus('pending');
    const timer = window.setTimeout(async () => {
      setSaveStatus('saving');
      try {
        const response = await fetch('/api/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || 'ફેરફાર સાચવી શક્યા નહીં.');
        setSaveStatus('saved');
        setNotice('');
      } catch (error) {
        setSaveStatus('error');
        setNotice(error.message);
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [data, loaded]);

  const activeStudents = useMemo(() => data?.students.filter((student) => student.isRemoved !== true) ?? [], [data]);
  const results = useMemo(
    () => data ? calculateClassResults(data, data.settings.resultMode) : [],
    [data],
  );
  const printPages = useMemo(() => data ? buildPrintPages(data, activeSheet, { selectedId: reportStudentId, secondId: reportSecondId }) : [], [data, activeSheet, reportStudentId, reportSecondId]);
  const closePrint = useCallback(() => setPrintOpen(false), []);
  const openPrint = useCallback(() => {
    if (activeSheet === 'home' || activeSheet === 'school') window.print();
    else setPrintOpen(true);
  }, [activeSheet]);
  useEffect(() => {
    const beforePrint = () => { if (data && activeSheet !== 'home' && activeSheet !== 'school' && !printOpen) flushSync(() => setPrintOpen(true)); };
    const keyboardPrint = (event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'p' && data && activeSheet !== 'home' && activeSheet !== 'school') { event.preventDefault(); setPrintOpen(true); } };
    window.addEventListener('beforeprint', beforePrint); window.addEventListener('keydown', keyboardPrint);
    return () => { window.removeEventListener('beforeprint', beforePrint); window.removeEventListener('keydown', keyboardPrint); };
  }, [data, activeSheet, printOpen]);

  const navigate = useCallback((sheetId) => {
    setPrintOpen(false);
    setActiveSheet(sheetId);
    if (window.location.hash !== `#/${sheetId}`) window.location.hash = `#/${sheetId}`;
    setNotice('');
  }, []);

  const changeSchool = useCallback((field, value) => {
    setData((current) => ({ ...current, school: { ...current.school, [field]: value } }));
  }, []);

  const updateStudent = useCallback((studentId, field, value) => {
    setData((current) => ({
      ...current,
      students: current.students.map((student) => student.id === studentId ? { ...student, [field]: value } : student),
    }));
  }, []);

  const addStudent = useCallback(() => {
    setData((current) => {
      if (current.students.length >= 100) {
        setNotice('વર્ગમાં વધુમાં વધુ ૧૦૦ વિદ્યાર્થીઓ ઉમેરી શકાય.');
        return current;
      }
      const rollNumber = Math.max(0, ...current.students.map((student) => Number(student.rollNumber) || 0)) + 1;
      const student = emptyStudent(rollNumber);
      return {
        ...current,
        students: [...current.students, student],
        marks: { ...current.marks, [student.id]: emptyMarks() },
        patrakB: { ...current.patrakB, [student.id]: { term1: Array(40).fill(null), term2: Array(40).fill(null) } },
      };
    });
    navigate('students');
  }, [navigate]);

  const updateMark = useCallback((studentId, term, subjectId, field, value) => {
    setData((current) => ({
      ...current,
      marks: {
        ...current.marks,
        [studentId]: {
          ...current.marks[studentId],
          [term]: {
            ...current.marks[studentId]?.[term],
            [subjectId]: { ...current.marks[studentId]?.[term]?.[subjectId], [field]: value },
          },
        },
      },
    }));
  }, []);

  const updatePatrak = useCallback((studentId, term, indicatorIndex, value) => {
    setData((current) => {
      const previous = current.patrakB[studentId]?.[term] ?? Array(40).fill(null);
      const ratings = [...previous];
      ratings[indicatorIndex] = value;
      return {
        ...current,
        patrakB: {
          ...current.patrakB,
          [studentId]: { ...current.patrakB[studentId], [term]: ratings },
        },
      };
    });
  }, []);

  const setResultMode = useCallback((mode) => {
    setData((current) => ({ ...current, settings: { ...current.settings, resultMode: mode } }));
  }, []);
  const changeSetting = useCallback((key, value) => setData((current) => ({ ...current, settings: { ...current.settings, [key]: value } })), []);

  async function restoreBackup(file) {
    try {
      const parsed = JSON.parse(await file.text());
      const response = await fetch('/api/restore', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'બેકઅપ પુનઃસ્થાપિત થયો નહીં.');
      setData(body);
      setNotice('બેકઅપ સફળતાપૂર્વક પુનઃસ્થાપિત થયો.');
      setSaveStatus('saved');
    } catch (error) {
      setNotice(error.message || 'આ બેકઅપ ફાઇલ વાંચી શકાઈ નહીં.');
    }
  }

  async function downloadBackup() {
    try {
      const response = await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'બેકઅપ ડાઉનલોડ થયો નહીં.');
      const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'std5-results-backup.json';
      link.click();
      URL.revokeObjectURL(url);
      setSaveStatus('saved');
      setNotice('બેકઅપ ફાઇલ ડાઉનલોડ થઈ.');
    } catch (error) {
      setNotice(error.message);
    }
  }

  if (!data) {
    return <div className="loading-screen"><div className="loading-mark">૫</div><p>{notice || 'પરિણામની માહિતી ખૂલે છે…'}</p>{saveStatus === 'error' && <button className="primary-button" type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>ફરી પ્રયાસ કરો</button>}</div>;
  }

  let page;
  switch (activeSheet) {
    case 'school':
      page = <SchoolSheet school={data.school} onChange={changeSchool} />;
      break;
    case 'students':
      page = <StudentsSheet students={data.students} onUpdate={updateStudent} onAdd={addStudent} />;
      break;
    case 'term1':
    case 'term2':
      page = <MarksEntry key={activeSheet} state={data} term={activeSheet} onMarkChange={updateMark} onPrint={openPrint} />;
      break;
    case 'patrakB1':
    case 'patrakB2':
      page = <MarksEntry key={activeSheet} state={data} term={activeSheet === 'patrakB1' ? 'term1' : 'term2'} personality onScoreChange={updatePatrak} onPrint={openPrint} />;
      break;
    case 'quarterly':
    case 'exam':
    case 'selfStudy':
      page = <MarksEntry key={activeSheet} state={data} assessment={activeSheet} onMarkChange={updateMark} onPrint={openPrint} />;
      break;
    case 'results':
    case 'resultSummary':
    case 'cTitle':
    case 'bTitle':
    case 'instructions':
    case 'top3':
      page = <WorkbookSheet key={activeSheet} state={data} source={SHEET_SOURCE[activeSheet]} onMarkChange={updateMark} onScoreChange={updatePatrak} onModeChange={setResultMode} onNavigate={navigate} onPrint={openPrint} />;
      break;
    case 'rank':
      page = <RankSheet state={data} results={results} />;
      break;
    case 'marksheet':
    case 'progress':
    case 'combined':
    case 'combinedTerm':
      page = <StudentReport
        state={data}
        sheetId={activeSheet}
        selectedId={reportStudentId}
        secondId={reportSecondId}
        onSelect={(id) => { setReportStudentId(id); setReportSecondId(null); }}
        onSecondSelect={setReportSecondId}
        onSettingsChange={changeSetting}
        onPrint={openPrint}
      />;
      break;
    default:
      page = <HomeSheet state={data} results={results} onNavigate={navigate} />;
  }

  return (
    <WorkbookShell
      school={data.school}
      activeSheet={activeSheet}
      onNavigate={navigate}
      saveStatus={saveStatus}
      onBackup={downloadBackup}
      onRestore={restoreBackup}
      onPrint={openPrint}
    >
      {notice && <div className={`notice ${saveStatus === 'error' ? 'notice-error' : ''}`} role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="સંદેશ બંધ કરો">×</button></div>}
      {page}
      {printOpen && <PrintPreview pages={printPages} onClose={closePrint} />}
    </WorkbookShell>
  );
}
