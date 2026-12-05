import { LEGAL_UPDATED } from '@/config/legal';

import type { LegalDoc } from './types';

export const cookies: LegalDoc = {
  id: 'cookies',
  title: 'Cookie Policy',
  updated: LEGAL_UPDATED,
  draft: true,
  sections: [
    {
      heading: 'Website',
      body: [
        'Our website sets no cookies and uses no analytics, advertising or tracking tools. Fonts are hosted on our own server, so your browser does not contact Google or other third parties.',
        'The website saves your language choice in your browser\'s local storage (key "fp-lang"). This is needed for the feature you asked for and is never sent to us. You can delete it in your browser settings.',
        'Our hosting provider [PLACEHOLDER: hosting provider] processes your IP address in server logs to deliver the website and keep it secure.',
      ],
    },
    {
      heading: 'App',
      body: [
        'The app stores data on your device that it needs to work: your login session, progress, settings and language. It contains no advertising or tracking SDKs and no session recording.',
      ],
    },
    {
      heading: 'Consent',
      body: [
        'Because we only use storage that is strictly necessary, no consent banner is shown. If we ever add analytics or other optional tools, we will ask for your consent first and update this page.',
      ],
    },
  ],
};
