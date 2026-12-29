/** Age someone reaches this year, from a 4-digit birth year. null while incomplete or implausible. */
export function ageFromYear(year: string, now = new Date()): number | null {
  if (!/^\d{4}$/.test(year)) return null;
  const age = now.getFullYear() - Number(year);
  return age >= 0 && age <= 120 ? age : null;
}

/** Age range from the App Store or Google Play. A missing bound is null. */
export type StoreAgeRange = { lowerBound: number | null; upperBound: number | null };

/**
 * True only if the whole range lies below the minimum age. A range that is not shared (both null)
 * or that contains the minimum age blocks nobody: the year of birth at sign-up still decides then.
 */
export const rangeBelow = ({ lowerBound, upperBound }: StoreAgeRange, min: number): boolean =>
  upperBound !== null && (upperBound < min || (upperBound === min && lowerBound !== null && lowerBound < min));
