// Rolled player names, the same in every language. Names are never typed in, so nobody has to
// show a real name and there is nothing to moderate.
import type { RandomInt } from './lib.ts';

const FIRST = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Theta', 'Vega', 'Sigma', 'Omega', 'Prime', 'Turbo', 'Macro', 'Micro', 'Swift', 'Lucky', 'Golden', 'Silver', 'Cobalt', 'Velvet', 'Cosmic', 'Nordic'];
const SECOND = ['Fox', 'Otter', 'Falcon', 'Bull', 'Bear', 'Lynx', 'Panda', 'Heron', 'Tiger', 'Koala', 'Badger', 'Raven', 'Puma', 'Gecko', 'Marlin', 'Bison', 'Ibex', 'Owl', 'Shark', 'Wolf'];

/** `tries` counts names that were already taken; the number gets longer so a free one is found soon. */
export function rollName(rand: RandomInt, tries = 0): string {
  const number = tries < 2 ? 10 + rand(90) : 1000 + rand(9000);
  return `${FIRST[rand(FIRST.length)]} ${SECOND[rand(SECOND.length)]} ${number}`;
}
