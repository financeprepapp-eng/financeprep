import { BUSINESS } from '@/config/legal';

import type { LegalDoc } from './types';

// Web page for people who no longer have the app. Google Play requires it (Data safety form).
export const deletion: LegalDoc = {
  en: {
    title: 'Delete your FinancePrep account',
    sections: [
      {
        heading: 'In the app',
        body: [
          '- Open FinancePrep and sign in.',
          '- Go to Profile, section Account, and tap "Delete account".',
          '- Confirm. Your account and its data are deleted at once.',
          'If you want a copy first, tap "Download my data" in the profile.',
        ],
      },
      {
        heading: 'Without the app',
        body: [
          `Write to ${BUSINESS.email} from the email address of your account, with the subject "Delete my account". We may ask a question to make sure it is you. We delete the account within 30 days and confirm it.`,
          'You can also ask us to delete only some of your data, for example your AI interviews, and keep the account.',
        ],
      },
      {
        heading: 'What is deleted',
        body: ['Your email address and login, learning progress, purchase status, and all AI interviews with their scores, feedback and your reports of AI answers. We also ask RevenueCat to delete your customer record.'],
      },
      {
        heading: 'What is kept, and for how long',
        body: [
          '- If you used a mock interview: a one-way code made from your email address, how many interviews were used, the start of a bought sprint and the internal number of the deleted account. This stops free interviews from being claimed again. We stop using it after 12 months and then delete it.',
          '- If you bought a sprint: how many of its interviews were used, with the transaction number of the store and without your account, until 6 months after the last interview.',
          '- Date, model, size and cost of AI requests, without any link to you.',
          `- Database backups: ${BUSINESS.backupRetention}. Server and login logs: ${BUSINESS.logRetention}.`,
          '- Purchase records at Apple or Google, as the law requires. Deleting the account does not refund a purchase.',
        ],
      },
    ],
  },
  de: {
    title: 'FinancePrep-Konto löschen',
    sections: [
      {
        heading: 'In der App',
        body: [
          '- Öffne FinancePrep und melde dich an.',
          '- Gehe zu Profil, Abschnitt Konto, und tippe auf «Konto löschen».',
          '- Bestätige. Dein Konto und seine Daten werden sofort gelöscht.',
          'Möchtest du vorher eine Kopie, tippe im Profil auf «Meine Daten herunterladen».',
        ],
      },
      {
        heading: 'Ohne die App',
        body: [
          `Schreibe von der E-Mail-Adresse deines Kontos an ${BUSINESS.email}, Betreff «Konto löschen». Eventuell fragen wir nach, um sicher zu sein, dass du es bist. Wir löschen das Konto innert 30 Tagen und bestätigen es dir.`,
          'Du kannst auch nur einen Teil deiner Daten löschen lassen, zum Beispiel deine KI-Interviews, und das Konto behalten.',
        ],
      },
      {
        heading: 'Was gelöscht wird',
        body: ['Deine E-Mail-Adresse und Anmeldung, dein Lernfortschritt, dein Kaufstatus und alle KI-Interviews mit Bewertungen, Feedback und deinen Meldungen von KI-Antworten. Ausserdem beauftragen wir RevenueCat, deinen Kundeneintrag zu löschen.'],
      },
      {
        heading: 'Was bleibt, und wie lange',
        body: [
          '- Falls du ein Übungsinterview genutzt hast: ein nicht umkehrbarer Code aus deiner E-Mail-Adresse, die Anzahl genutzter Interviews, der Beginn eines gekauften Sprints und die interne Nummer des gelöschten Kontos. So lassen sich Gratis-Interviews nicht mehrfach beziehen. Nach 12 Monaten verwenden wir den Eintrag nicht mehr und löschen ihn dann.',
          '- Falls du einen Sprint gekauft hast: wie viele seiner Interviews genutzt wurden, mit der Transaktionsnummer des Stores und ohne dein Konto, bis 6 Monate nach dem letzten Interview.',
          '- Datum, Modell, Umfang und Kosten von KI-Anfragen, ohne Bezug zu dir.',
          `- Datenbank-Backups: ${BUSINESS.backupRetention}. Server- und Anmeldeprotokolle: ${BUSINESS.logRetention}.`,
          '- Kaufbelege bei Apple oder Google, soweit das Gesetz es verlangt. Das Löschen des Kontos erstattet keinen Kauf.',
        ],
      },
    ],
  },
};
