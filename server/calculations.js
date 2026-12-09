export const SUBJECTS = [
  { id: 'gujarati', label: 'ગુજરાતી' },
  { id: 'math', label: 'ગણિત' },
  { id: 'environment', label: 'પર્યાવરણ' },
  { id: 'english', label: 'અંગ્રેજી' },
  { id: 'hindi', label: 'હિન્દી' },
];

function numericMark(value) {
  if (value === 'AB') return 0;
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function hasMark(value) {
  return value === 'AB' || (typeof value === 'number' && Number.isFinite(value));
}

function sumEntered(values) {
  const entered = values.filter(hasMark);
  if (!entered.length) return null;
  return entered.reduce((sum, value) => sum + (numericMark(value) ?? 0), 0);
}

function grade(score, mode) {
  if (score === null || score === undefined) return '';
  const cutoffs = mode === 'term' ? [80, 65, 50, 35] : [160, 130, 100, 70];
  if (score >= cutoffs[0]) return 'A';
  if (score >= cutoffs[1]) return 'B';
  if (score >= cutoffs[2]) return 'C';
  if (score >= cutoffs[3]) return 'D';
  return 'E';
}

function overallGrade(score, mode) {
  if (score === null || score === undefined) return '';
  const cutoffs = mode === 'term' ? [560, 455, 350, 245] : [960, 780, 600, 420];
  if (score >= cutoffs[0]) return 'A';
  if (score >= cutoffs[1]) return 'B';
  if (score >= cutoffs[2]) return 'C';
  if (score >= cutoffs[3]) return 'D';
  return 'E';
}

function termSubject(state, studentId, term, subjectId) {
  const marks = state.marks?.[studentId]?.[term]?.[subjectId] ?? {};
  const entries = [marks.quarterly, marks.exam, marks.selfStudy];
  return {
    score: sumEntered(entries),
    complete: entries.every(hasMark),
    components: {
      quarterly: marks.quarterly ?? null,
      exam: marks.exam ?? null,
      selfStudy: marks.selfStudy ?? null,
    },
  };
}

function patrakTerm(state, studentId, term) {
  const ratings = state.patrakB?.[studentId]?.[term] ?? Array(40).fill(null);
  const score = sumEntered(ratings);
  return {
    score,
    complete: ratings.length === 40 && ratings.every(hasMark),
    ratings,
  };
}

export function calculateStudentResult(state, studentId, mode = state.settings?.resultMode ?? 'term') {
  const student = state.students.find((item) => item.id === studentId);
  if (!student) return null;
  const subjectResults = SUBJECTS.map(({ id, label }) => {
    const first = termSubject(state, studentId, 'term1', id);
    const second = termSubject(state, studentId, 'term2', id);
    const score = mode === 'term'
      ? first.score
      : first.score === null && second.score === null
        ? null
        : (first.score ?? 0) + (second.score ?? 0);
    return {
      id,
      label,
      score,
      grade: grade(score, mode),
      complete: mode === 'term' ? first.complete : first.complete && second.complete,
      term1: first,
      term2: second,
    };
  });

  const b1 = patrakTerm(state, studentId, 'term1');
  const b2 = patrakTerm(state, studentId, 'term2');
  const personalityScore = mode === 'term'
    ? b1.score
    : b1.score === null && b2.score === null
      ? null
      : Math.round(((b1.score ?? 0) + (b2.score ?? 0)) / 2);
  const personalityComplete = mode === 'term' ? b1.complete : b1.complete && b2.complete;
  const subjectSum = sumEntered(subjectResults.map((item) => item.score));
  const total = subjectSum === null && personalityScore === null
    ? null
    : (subjectSum ?? 0) + (personalityScore ?? 0);
  const maxTotal = mode === 'term' ? 700 : 1200;
  const percentage = total === null ? null : (total / maxTotal) * 100;
  const complete = subjectResults.every((item) => item.complete) && personalityComplete;
  const failedSubjects = subjectResults.filter((item) => item.grade === 'E').length;

  let status = '';
  if (mode === 'annual') {
    if (!complete) {
      status = 'અપૂર્ણ';
    } else if (student.isDisabled === true) {
      status = percentage > 19.99 ? 'પાસ' : 'નાપાસ';
    } else if (failedSubjects === 0) {
      status = 'પાસ';
    } else if (failedSubjects === 1) {
      status = 'વર્ગ બઢતી';
    } else {
      status = 'નાપાસ';
    }
  }

  return {
    studentId,
    rollNumber: student.rollNumber,
    studentName: student.name,
    attendanceDays: student.attendanceDays,
    isDisabled: student.isDisabled === true,
    mode,
    subjects: subjectResults,
    personalityScore,
    personalityGrade: grade(personalityScore, 'annual'),
    personalityComplete,
    total,
    maxTotal,
    percentage,
    overallGrade: overallGrade(total, mode),
    failedSubjects,
    complete,
    status,
  };
}

function ranksFor(results, valueOf) {
  const ranked = results
    .map((result) => ({ id: result.studentId, score: valueOf(result) }))
    .filter((item) => typeof item.score === 'number' && Number.isFinite(item.score))
    .sort((a, b) => b.score - a.score);
  const ranks = new Map();
  let previousScore = null;
  let currentRank = 0;
  ranked.forEach((item, index) => {
    if (item.score !== previousScore) currentRank = index + 1;
    ranks.set(item.id, currentRank);
    previousScore = item.score;
  });
  return ranks;
}

export function calculateClassResults(state, mode = state.settings?.resultMode ?? 'term') {
  const results = state.students
    .filter((student) => student.isRemoved !== true)
    .map((student) => calculateStudentResult(state, student.id, mode));
  const overallRanks = ranksFor(results.filter((result) => result.complete), (result) => result.total);
  const subjectRanks = new Map(SUBJECTS.map(({ id }) => [
    id,
    ranksFor(results, (result) => result.subjects.find((subject) => subject.id === id)?.score),
  ]));
  return results
    .map((result) => ({
      ...result,
      rank: overallRanks.get(result.studentId) ?? null,
      subjectRanks: Object.fromEntries(SUBJECTS.map(({ id }) => [id, subjectRanks.get(id).get(result.studentId) ?? null])),
    }))
    .sort((a, b) => {
      if (a.rank === null && b.rank === null) return String(a.studentName).localeCompare(String(b.studentName), 'gu');
      if (a.rank === null) return 1;
      if (b.rank === null) return -1;
      return a.rank - b.rank || String(a.studentName).localeCompare(String(b.studentName), 'gu');
    });
}
