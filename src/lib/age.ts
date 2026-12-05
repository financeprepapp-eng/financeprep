/** Age someone reaches this year, from a 4-digit birth year. null while incomplete or implausible. */
export function ageFromYear(year: string, now = new Date()): number | null {
  if (!/^\d{4}$/.test(year)) return null;
  const age = now.getFullYear() - Number(year);
  return age >= 0 && age <= 120 ? age : null;
}
