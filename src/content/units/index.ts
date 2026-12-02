import type { Unit } from '../types';
import { FOUNDATION_UNITS } from './foundations';
import { IB_UNITS } from './ib';
import { IB_ADVANCED_UNITS } from './ib-advanced';
import { PE_UNITS } from './pe';
import { QUANT_RESEARCHER_UNITS, QUANT_TRADER_UNITS, QUANT_UNITS } from './quant';

export const UNITS: Unit[] = [
  ...FOUNDATION_UNITS,
  ...IB_UNITS,
  ...IB_ADVANCED_UNITS,
  ...PE_UNITS,
  ...QUANT_UNITS,
  ...QUANT_TRADER_UNITS,
  ...QUANT_RESEARCHER_UNITS,
];
