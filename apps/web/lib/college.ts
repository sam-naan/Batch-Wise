// The college this deployment serves. Name/city can be overridden per deployment.
export const COLLEGE = {
  name: process.env.NEXT_PUBLIC_COLLEGE_NAME || 'Jain College of Engineering',
  city: process.env.NEXT_PUBLIC_COLLEGE_CITY || 'Belagavi',
  university: 'Visvesvaraya Technological University',
  logo: '/college-logo.png',
};

/** VTU USN, e.g. 2JI24CS109: region + college code + joining year + branch + roll number. */
export const USN_PATTERN = /^[0-9][A-Z]{2}[0-9]{2}[A-Z]{2}[0-9]{3}$/;
export const USN_EXAMPLE = '2JI24CS109';

export function parseUsn(usn: string): { year: number; branch: string; roll: string } | null {
  const value = usn.trim().toUpperCase();
  if (!USN_PATTERN.test(value)) return null;
  return { year: 2000 + Number(value.slice(3, 5)), branch: value.slice(5, 7), roll: value.slice(7) };
}
