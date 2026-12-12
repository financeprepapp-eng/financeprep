import type { Unit } from '../types';
import { FOUNDATION_UNITS } from './foundations';
import { IB_UNITS } from './ib';
import { IB_ADVANCED_UNITS } from './ib-advanced';
import { PE_UNITS } from './pe';
import { PE_ADVANCED_UNITS } from './pe-advanced';
import { QUANT_RESEARCHER_UNITS, QUANT_TRADER_UNITS, QUANT_UNITS } from './quant';
import {
  QUANT_ADVANCED_UNITS,
  QUANT_RESEARCHER_ADVANCED_UNITS,
  QUANT_TRADER_ADVANCED_UNITS,
} from './quant-advanced';
import { QUANT_ROADMAP_UNITS } from './quant-roadmap';

export const UNITS: Unit[] = [
  ...FOUNDATION_UNITS,
  ...IB_UNITS,
  ...IB_ADVANCED_UNITS,
  ...PE_UNITS,
  ...PE_ADVANCED_UNITS,
  ...QUANT_UNITS,
  ...QUANT_ADVANCED_UNITS,
  ...QUANT_ROADMAP_UNITS,
  ...QUANT_TRADER_UNITS,
  ...QUANT_TRADER_ADVANCED_UNITS,
  ...QUANT_RESEARCHER_UNITS,
  ...QUANT_RESEARCHER_ADVANCED_UNITS,
];
