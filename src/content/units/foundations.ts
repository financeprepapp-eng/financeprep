import type { Unit } from '../types';

export const FOUNDATION_UNITS: Unit[] = [
  {
    id: 'f1',
    title: 'Finance basics',
    description: 'Time value of money, interest and returns',
    draft: true,
    lessons: [
      {
        id: 'f1-l1',
        title: 'Time value of money',
        exercises: [
          {
            id: 'f1-l1-e1',
            type: 'mc',
            prompt: 'Why is $100 today worth more than $100 in one year?',
            options: [
              'Because it can be invested and earn a return',
              'Because banks charge fees',
              'Because prices always fall',
              'It is not worth more',
            ],
            answer: 0,
            explanation: 'Money today can be invested to earn interest, so it grows to more than $100 by next year.',
          },
          {
            id: 'f1-l1-e2',
            type: 'number',
            prompt: 'You invest $1,000 at 10% per year. What is it worth after 1 year?',
            answer: 1100,
            unit: '$',
            explanation: 'FV = 1,000 × (1 + 0.10) = 1,100.',
          },
        ],
      },
    ],
  },
];
