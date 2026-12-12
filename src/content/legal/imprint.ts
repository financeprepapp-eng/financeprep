import { BUSINESS, LEGAL_UPDATED } from '@/config/legal';

import type { LegalDoc } from './types';

export const imprint: LegalDoc = {
  id: 'imprint',
  title: 'Imprint',
  updated: LEGAL_UPDATED,
  draft: true,
  sections: [
    {
      heading: 'Operator',
      body: [BUSINESS.name, BUSINESS.street, BUSINESS.town, BUSINESS.country, `Email: ${BUSINESS.email}`],
    },
    {
      heading: 'Responsible for content',
      body: [BUSINESS.responsible],
    },
    {
      heading: 'Register',
      body: [BUSINESS.register],
    },
    {
      heading: 'Disclaimer',
      body: [
        'The content of FinancePrep is for education and interview practice only and is not financial or investment advice. We check it carefully but cannot guarantee that it is complete, correct or up to date. We are not responsible for the content of external websites we link to.',
      ],
    },
    {
      heading: 'Images and assets',
      body: [
        'Icons: Ionicons (MIT licence). Fonts on the website: Manrope, Inter and IBM Plex Mono (SIL Open Font License 1.1). App icon: [PLACEHOLDER: final app icon and its source; the current one is the Expo template logo and must be replaced before release].',
      ],
    },
  ],
};
