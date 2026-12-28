import { BUSINESS } from '@/config/legal';

import type { LegalDoc } from './types';

export const cookies: LegalDoc = {
  en: {
    title: 'Cookie Policy',
    sections: [
      {
        heading: 'Website',
        body: [
          'Our website sets no cookies and uses no analytics, advertising or tracking tools. Fonts and images are hosted with the website, so your browser does not contact Google or other font services.',
          'The website saves your language choice in your browser\'s local storage (key "fp-lang"). This is needed for the function you asked for and is never sent to us. You can delete it in your browser settings.',
          'If you use the waitlist form, your browser sends your entry to our database provider Supabase. No cookie is set for this. See the Privacy Policy.',
          `Our hosting provider ${BUSINESS.hosting} processes your IP address in server logs to deliver the website and keep it secure.`,
        ],
      },
      {
        heading: 'App',
        body: [
          'The app uses no cookies. It stores data on your device that it needs to work: your login, progress, practice plan, language, colors, sound and vibration settings.',
          'It contains no advertising or tracking tools and no session recording, and it does not read the advertising ID of your device.',
        ],
      },
      {
        heading: 'Consent',
        body: [
          'Because we only use storage that is strictly necessary, we show no consent banner. If we ever add analytics or other optional tools, we will ask for your consent first and update this page.',
        ],
      },
    ],
  },
  de: {
    title: 'Cookie-Richtlinie',
    sections: [
      {
        heading: 'Website',
        body: [
          'Unsere Website setzt keine Cookies und verwendet keine Analyse-, Werbe- oder Tracking-Tools. Schriften und Bilder liegen bei der Website selbst. Dein Browser nimmt also keinen Kontakt zu Google oder anderen Schriftdiensten auf.',
          'Die Website speichert deine Sprachwahl im lokalen Speicher deines Browsers (Schlüssel «fp-lang»). Das ist für die von dir gewünschte Funktion nötig und wird nie an uns gesendet. Du kannst den Eintrag in den Browser-Einstellungen löschen.',
          'Wenn du das Formular der Warteliste nutzt, sendet dein Browser deinen Eintrag an unseren Datenbank-Anbieter Supabase. Dafür wird kein Cookie gesetzt. Mehr dazu in der Datenschutzerklärung.',
          `Unser Hosting-Anbieter ${BUSINESS.hosting} verarbeitet deine IP-Adresse in Server-Protokollen, um die Website auszuliefern und zu schützen.`,
        ],
      },
      {
        heading: 'App',
        body: [
          'Die App verwendet keine Cookies. Sie speichert auf deinem Gerät, was sie zum Funktionieren braucht: deine Anmeldung, Fortschritt, Übungsplan, Sprache, Farben sowie Ton- und Vibrationseinstellungen.',
          'Sie enthält keine Werbe- oder Tracking-Tools und keine Sitzungsaufzeichnung, und sie liest die Werbe-ID deines Geräts nicht aus.',
        ],
      },
      {
        heading: 'Einwilligung',
        body: [
          'Weil wir nur unbedingt nötige Speicherung verwenden, zeigen wir kein Einwilligungsbanner. Sollten wir je Analyse- oder andere freiwillige Tools einbauen, fragen wir dich vorher um deine Einwilligung und passen diese Seite an.',
        ],
      },
    ],
  },
};
