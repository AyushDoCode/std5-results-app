// Exact source values decoded with the HARIKRISHNA character mapping.
// These substitutions deliberately leave custom school edits untouched.
export const LEGACY_SCHOOL_TEXT = {
  village: ['bmri[l)', 'બમરોલી'],
  payCenterName: ['SiLi n>br -297', 'શાળા નંબર -૨૯૭'],
  crc: ['s).air.s) -34', 'સી.આર.સી -૩૪'],
  teacherName: ['(nl[Sk&mir k[. pT[l', 'નિલેશકુમાર કે. પટેલ'],
};

export function normalizeSchoolText(state) {
  if (!state?.school) return state;
  const school = { ...state.school };
  for (const [key, [source, unicode]] of Object.entries(LEGACY_SCHOOL_TEXT)) {
    if (school[key] === source) school[key] = unicode;
  }
  return { ...state, school };
}
