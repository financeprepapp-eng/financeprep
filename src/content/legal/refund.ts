import { BUSINESS, LEGAL_UPDATED } from '@/config/legal';

import type { LegalDoc } from './types';

export const refund: LegalDoc = {
  id: 'refund',
  title: 'Refund Policy',
  updated: LEGAL_UPDATED,
  draft: true,
  sections: [
    {
      heading: 'What you buy',
      body: [
        'The 4-week IB sprint is a one-time purchase. It does not renew, so there is nothing to cancel and you will not be charged again.',
      ],
    },
    {
      heading: 'How to get a refund',
      body: [
        'All payments go through Apple or Google, so refunds are decided and paid by them:',
        '- App Store: reportaproblem.apple.com, sign in, choose the purchase and "Request a refund".',
        '- Google Play: play.google.com > Account > Order history, or the Google Play help centre "Request a refund".',
        `If something did not work (for example the sprint did not unlock), email ${BUSINESS.email} first. We fix the problem or support your refund request.`,
      ],
    },
    {
      heading: 'Right of withdrawal (EU/EEA)',
      body: [
        'Consumers in the EU/EEA generally have a 14-day right of withdrawal for online purchases. For digital content that starts immediately, this right can end once delivery has begun, if you agreed to that during checkout. The App Store and Google Play handle this according to their terms. Swiss law does not provide a general right of withdrawal for online purchases.',
      ],
    },
    {
      heading: 'Your statutory rights',
      body: ['This policy does not limit any rights you have under mandatory law if the service is defective.'],
    },
  ],
};
