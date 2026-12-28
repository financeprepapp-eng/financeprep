import { BUSINESS } from '@/config/legal';

import type { LegalDoc } from './types';

export const refund: LegalDoc = {
  en: {
    title: 'Refund Policy',
    sections: [
      {
        heading: 'What you buy',
        body: ['The 4-week IB sprint is a one-time purchase. It does not renew, so there is nothing to cancel and you will not be charged again.'],
      },
      {
        heading: 'How to get a refund',
        body: [
          'Apple or Google takes the payment and pays refunds back. Ask for it there:',
          '- App Store: reportaproblem.apple.com, sign in, choose "Request a refund" and the purchase.',
          '- Google Play: play.google.com, your profile picture, Payments & subscriptions, Budget & order history, "Report a problem".',
          `If something did not work (for example the sprint did not unlock), you can also write to ${BUSINESS.email}. We fix the problem or support your refund request.`,
          'When a purchase is refunded, the sprint ends. Your progress and your interviews stay in your account.',
          'Deleting your account does not refund a purchase. Ask for the refund first.',
        ],
      },
      {
        heading: 'Right of withdrawal (EU/EEA)',
        body: [
          'Consumers in the EU/EEA generally have 14 days to withdraw from an online purchase without giving a reason. For digital content this right can end early if you expressly agreed that delivery starts at once and confirmed that you lose the right by doing so.',
          `To withdraw, tell us clearly within 14 days of the purchase, for example by email to ${BUSINESS.email}: your name, the email address of your account, the purchase and its date. No form is needed. We confirm by email that we received it. You can also use the refund page of the store.`,
          'If the withdrawal is valid, you get the full price back, at the latest 14 days after we received it, by the same means of payment.',
          'Swiss law has no general right of withdrawal for online purchases. You can still ask for a refund as described above.',
        ],
      },
      {
        heading: 'Your statutory rights',
        body: ['This policy does not limit any rights you have under mandatory law, for example if the service is defective.'],
      },
    ],
  },
  de: {
    title: 'Rückerstattung und Widerruf',
    sections: [
      {
        heading: 'Was du kaufst',
        body: ['Der 4-Wochen-IB-Sprint ist ein einmaliger Kauf. Er verlängert sich nicht. Du musst also nichts kündigen und wirst nicht noch einmal belastet.'],
      },
      {
        heading: 'So bekommst du dein Geld zurück',
        body: [
          'Apple oder Google nimmt die Zahlung entgegen und zahlt Rückerstattungen aus. Stelle den Antrag dort:',
          '- App Store: reportaproblem.apple.com, anmelden, «Rückerstattung anfordern» und den Kauf wählen.',
          '- Google Play: play.google.com, dein Profilbild, «Zahlungen und Abos», «Budget und Bestellverlauf», «Problem melden».',
          `Hat etwas nicht funktioniert (zum Beispiel wurde der Sprint nicht freigeschaltet), kannst du auch an ${BUSINESS.email} schreiben. Wir beheben das Problem oder unterstützen deinen Antrag.`,
          'Wird ein Kauf erstattet, endet der Sprint. Dein Fortschritt und deine Interviews bleiben in deinem Konto.',
          'Das Löschen deines Kontos erstattet keinen Kauf. Beantrage die Rückerstattung vorher.',
        ],
      },
      {
        heading: 'Widerrufsrecht (EU/EWR)',
        body: [
          'Verbraucherinnen und Verbraucher in der EU und im EWR können einen Online-Kauf in der Regel innert 14 Tagen ohne Angabe von Gründen widerrufen. Bei digitalen Inhalten kann dieses Recht früher enden, wenn du ausdrücklich zugestimmt hast, dass die Lieferung sofort beginnt, und bestätigt hast, dass du das Recht dadurch verlierst.',
          `Für den Widerruf genügt eine eindeutige Mitteilung innert 14 Tagen nach dem Kauf, zum Beispiel per E-Mail an ${BUSINESS.email}: dein Name, die E-Mail-Adresse deines Kontos, der Kauf und sein Datum. Ein Formular ist nicht nötig. Wir bestätigen dir den Eingang per E-Mail. Du kannst auch die Rückerstattungsseite des Stores nutzen.`,
          'Ist der Widerruf gültig, bekommst du den ganzen Preis zurück, spätestens 14 Tage nach Eingang und über dasselbe Zahlungsmittel.',
          'Das Schweizer Recht kennt kein allgemeines Widerrufsrecht für Online-Käufe. Du kannst trotzdem wie oben beschrieben eine Rückerstattung beantragen.',
        ],
      },
      {
        heading: 'Deine gesetzlichen Rechte',
        body: ['Diese Regeln schränken keine Rechte ein, die dir nach zwingendem Recht zustehen, zum Beispiel bei einer mangelhaften Leistung.'],
      },
    ],
  },
};
