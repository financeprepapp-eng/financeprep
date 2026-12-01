import { mc } from './build';
import type { MultipleChoice } from './types';

// Three short placement questions in onboarding, one per area. Draft: review before launch.
export const PLACEMENT_DRAFT = true;

export const PLACEMENT: MultipleChoice[] = [
  mc(
    'Equity value is $100m, debt $40m and cash $10m. What is the enterprise value?',
    ['$90m', '$130m', '$150m'],
    1,
    'EV = equity value + debt − cash = 100 + 40 − 10 = $130m.'
  ),
  mc(
    'Which financial statement shows cash flow from operations?',
    ['Balance sheet', 'Income statement', 'Cash flow statement'],
    2,
    'The cash flow statement splits cash into operating, investing and financing activities.'
  ),
  mc(
    'You roll a fair die once. What is the expected value?',
    ['3', '3.5', '4'],
    1,
    'EV = (1 + 2 + 3 + 4 + 5 + 6) / 6 = 3.5.'
  ),
].map((e, i) => ({ ...e, id: `placement-${i + 1}` }));
