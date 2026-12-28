import { BUSINESS } from '@/config/legal';

import type { LegalDoc } from './types';

export const imprint: LegalDoc = {
  en: {
    title: 'Imprint',
    sections: [
      { heading: 'Operator', body: [BUSINESS.name, BUSINESS.street, BUSINESS.town, BUSINESS.country, `Email: ${BUSINESS.email}`] },
      { heading: 'Responsible for content', body: [BUSINESS.responsible] },
      { heading: 'Register', body: [BUSINESS.register] },
      {
        heading: 'Disclaimer',
        body: [
          'The content of FinancePrep is for education and interview practice only and is not financial or investment advice. We check it carefully but cannot guarantee that it is complete, correct or up to date. We are not responsible for the content of external websites we link to.',
          'FinancePrep is not affiliated with, sponsored by or endorsed by any bank, fund, university or other company mentioned in the app. Such names belong to their owners.',
        ],
      },
      {
        heading: 'Images and assets',
        body: [
          'The characters were created with AI image tools. The app sounds were made by us. Icons: Ionicons (MIT licence). Fonts: Josefin Sans in the app; Manrope, Inter and IBM Plex Mono on the website (all SIL Open Font License 1.1).',
        ],
      },
    ],
  },
  de: {
    title: 'Impressum',
    sections: [
      { heading: 'Betreiber', body: [BUSINESS.name, BUSINESS.street, BUSINESS.town, BUSINESS.countryDe, `E-Mail: ${BUSINESS.email}`] },
      { heading: 'Verantwortlich für den Inhalt', body: [BUSINESS.responsible] },
      { heading: 'Register', body: [BUSINESS.register] },
      {
        heading: 'Haftungshinweis',
        body: [
          'Die Inhalte von FinancePrep dienen nur der Bildung und der Vorbereitung auf Bewerbungsgespräche. Sie sind keine Finanz- oder Anlageberatung. Wir prüfen sie sorgfältig, können aber nicht garantieren, dass sie vollständig, richtig oder aktuell sind. Für Inhalte fremder Websites, auf die wir verlinken, sind wir nicht verantwortlich.',
          'FinancePrep ist mit keiner Bank, keinem Fonds, keiner Hochschule und keinem anderen in der App genannten Unternehmen verbunden und wird von keinem unterstützt oder empfohlen. Solche Namen gehören ihren Inhabern.',
        ],
      },
      {
        heading: 'Bilder und Material',
        body: [
          'Die Figuren wurden mit KI-Bildwerkzeugen erstellt. Die Töne der App haben wir selbst gemacht. Symbole: Ionicons (MIT-Lizenz). Schriften: Josefin Sans in der App; Manrope, Inter und IBM Plex Mono auf der Website (alle SIL Open Font License 1.1).',
        ],
      },
    ],
  },
};
