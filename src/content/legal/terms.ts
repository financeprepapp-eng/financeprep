import { BUSINESS, MIN_ACCOUNT_AGE } from '@/config/legal';
import { OFFER } from '@/config/offer';

import type { LegalDoc } from './types';

export const terms: LegalDoc = {
  en: {
    title: 'Terms of Use',
    sections: [
      {
        heading: 'Who we are',
        body: [
          `These terms apply to the FinancePrep app and website, run by ${BUSINESS.name}, ${BUSINESS.street}, ${BUSINESS.town}, ${BUSINESS.country} ("we"). Contact: ${BUSINESS.email}.`,
        ],
      },
      {
        heading: 'The service',
        body: [
          'FinancePrep is a self-study app for finance interview preparation: short lessons, a review queue, progress reports and AI mock interviews. It is not a course with teachers: there is no personal tutoring, no supervision of your learning by a person and no certificate.',
          'FinancePrep is an educational tool. It is not financial, investment, legal or career advice, and it does not guarantee an interview invitation, a job offer or any exam result.',
          'Some lessons are marked as drafts and may still contain mistakes. If you find one, please tell us.',
        ],
      },
      {
        heading: 'AI mock interviews',
        body: [
          'You talk to an AI, not to a person. Questions, answers, scores and tips are generated automatically and can be wrong, incomplete or inconsistent. Check important facts yourself. A score says nothing certain about your chances in a real application.',
          'The interview only works if you allow us to send your answers to our AI provider (see the Privacy Policy).',
          'Do not enter sensitive personal information, other people\'s personal data or confidential information, for example from your employer.',
        ],
      },
      {
        heading: 'Your account',
        body: [
          `You must be at least ${MIN_ACCOUNT_AGE} years old to create an account. You can use the lessons without an account as a guest.`,
          'Use your own email address, keep your password secret and do not share your account. You can delete your account at any time in the app (Profile > Delete account).',
        ],
      },
      {
        heading: 'Purchases: the 4-week IB sprint',
        body: [
          `The sprint is a one-time in-app purchase. It unlocks the full IB path, your practice plan, ${OFFER.sprintMocks} mock interviews and progress reports for ${OFFER.sprintDays} days from the purchase. Unused interviews expire when it ends.`,
          'It is not a subscription and does not renew. There are no hidden fees: the price shown in the App Store or Google Play before you confirm, including any taxes, is the total price.',
          'If you are under 18, you need the permission of a parent or guardian before you buy, unless the law allows you to buy on your own.',
          'Payment is processed by Apple or Google under their terms. For refunds and the right of withdrawal, see our Refund Policy.',
          'What is free: the diagnostic, one lesson, your review queue, one mock interview and a sample report.',
        ],
      },
      {
        heading: 'Fair use',
        body: [
          'Do not misuse the service: no attempts to break security, copy content in bulk, overload the servers, get around limits, resell access or use the AI interview to create unlawful or harmful content.',
          'If you do, we may limit or close your account. Except in serious cases we warn you first, and you can write to us if you think we made a mistake.',
        ],
      },
      {
        heading: 'Content and rights',
        body: [
          'Lessons, texts, design and software belong to us or our licensors. You may use them on your own devices for your own learning. You may not copy, publish or sell them.',
          'You keep the rights to what you write in the AI interview. You allow us to process it to provide the service (see the Privacy Policy).',
        ],
      },
      {
        heading: 'Availability and changes',
        body: [
          'We work to keep FinancePrep available but cannot guarantee uninterrupted service. To protect the service, the number of AI requests per person and per day is limited. We may change or improve features. If something you paid for is not available for a longer time during an active sprint, we extend the sprint or support a refund.',
        ],
      },
      {
        heading: 'Liability',
        body: [
          'We are liable without limitation for intent and gross negligence, for injury to life, body or health, and wherever the law does not allow a limitation. Otherwise, as far as the law allows, we are not liable for slight negligence, for indirect damage or for decisions you make based on the app\'s content or AI feedback. Mandatory consumer rights in your country remain unaffected.',
        ],
      },
      {
        heading: 'If you use the app from the App Store',
        body: [
          'These terms are between you and us, not with Apple. We alone are responsible for the app and its content.',
          'You may use the app on Apple devices you own or control, as the App Store usage rules allow, including through Family Sharing where it is available for this app.',
          'Support comes from us. Apple has no duty to provide maintenance or support. If the app does not meet a warranty that applies, you can tell Apple, and Apple will refund the purchase price. As far as the law allows, Apple has no other warranty obligation.',
          'We, not Apple, handle claims about the app: product liability, legal requirements, consumer protection and privacy, and claims that the app infringes the rights of others.',
          'You confirm that you are not in a country under a US government embargo and not on a US list of prohibited or restricted parties.',
          'Apple and its subsidiaries are third-party beneficiaries of these terms and may enforce them against you.',
        ],
      },
      {
        heading: 'Law and disputes',
        body: [
          `Swiss law applies. The courts at ${BUSINESS.venue} have jurisdiction. If you are a consumer, you keep the protection of the mandatory law of your country of residence and can also sue there.`,
          'If you have a problem, write to us first. We usually find a solution. We do not take part in dispute resolution before a consumer arbitration board unless the law obliges us to.',
        ],
      },
      {
        heading: 'Changes to these terms',
        body: [
          'We may update these terms, for example for new features or new laws. We tell you in the app or by email before a significant change takes effect. If you do not agree, you can delete your account. A sprint you have already bought keeps the conditions that applied when you bought it.',
          'If one part of these terms is invalid, the rest still applies.',
        ],
      },
    ],
  },
  de: {
    title: 'Nutzungsbedingungen',
    sections: [
      {
        heading: 'Wer wir sind',
        body: [
          `Diese Bedingungen gelten für die App und die Website FinancePrep, betrieben von ${BUSINESS.name}, ${BUSINESS.street}, ${BUSINESS.town}, ${BUSINESS.countryDe} («wir»). Kontakt: ${BUSINESS.email}.`,
        ],
      },
      {
        heading: 'Das Angebot',
        body: [
          'FinancePrep ist eine App zum Selbststudium für die Vorbereitung auf Bewerbungsgespräche in der Finanzwelt: kurze Lektionen, Wiederholungen, Fortschrittsberichte und KI-Übungsinterviews. Es ist kein Kurs mit Lehrpersonen: Es gibt keine persönliche Betreuung, keine Überwachung deines Lernens durch einen Menschen und kein Zertifikat.',
          'FinancePrep dient der Bildung. Es ist keine Finanz-, Anlage-, Rechts- oder Karriereberatung und garantiert keine Einladung zum Gespräch, kein Jobangebot und kein Prüfungsergebnis.',
          'Einige Lektionen sind als Entwurf markiert und können noch Fehler enthalten. Wenn du einen findest, sag es uns bitte.',
        ],
      },
      {
        heading: 'KI-Übungsinterviews',
        body: [
          'Du sprichst mit einer KI, nicht mit einem Menschen. Fragen, Antworten, Bewertungen und Tipps werden automatisch erzeugt und können falsch, unvollständig oder widersprüchlich sein. Prüfe wichtige Fakten selbst. Eine Bewertung sagt nichts Sicheres über deine Chancen in einer echten Bewerbung.',
          'Das Interview funktioniert nur, wenn du uns erlaubst, deine Antworten an unseren KI-Anbieter zu senden (siehe Datenschutzerklärung).',
          'Gib keine heiklen persönlichen Angaben, keine Daten anderer Personen und nichts Vertrauliches ein, zum Beispiel von deinem Arbeitgeber.',
        ],
      },
      {
        heading: 'Dein Konto',
        body: [
          `Für ein Konto musst du mindestens ${MIN_ACCOUNT_AGE} Jahre alt sein. Die Lektionen kannst du als Gast ohne Konto nutzen.`,
          'Verwende deine eigene E-Mail-Adresse, halte dein Passwort geheim und teile dein Konto nicht. Du kannst dein Konto jederzeit in der App löschen (Profil > Konto löschen).',
        ],
      },
      {
        heading: 'Käufe: der 4-Wochen-IB-Sprint',
        body: [
          `Der Sprint ist ein einmaliger In-App-Kauf. Er schaltet ab dem Kauf für ${OFFER.sprintDays} Tage den ganzen IB-Pfad, deinen Übungsplan, ${OFFER.sprintMocks} Übungsinterviews und Fortschrittsberichte frei. Nicht genutzte Interviews verfallen am Ende.`,
          'Er ist kein Abo und verlängert sich nicht. Es gibt keine versteckten Kosten: Der Preis, den der App Store oder Google Play vor der Bestätigung anzeigt, ist der Gesamtpreis inklusive Steuern.',
          'Bist du unter 18, brauchst du vor dem Kauf die Erlaubnis deiner Eltern oder deiner gesetzlichen Vertretung, ausser das Gesetz erlaubt dir den Kauf allein.',
          'Die Zahlung wickeln Apple oder Google nach ihren Bedingungen ab. Zu Rückerstattung und Widerruf siehe «Rückerstattung und Widerruf».',
          'Gratis sind: der Einstufungstest, eine Lektion, deine Wiederholungen, ein Übungsinterview und ein Beispielbericht.',
        ],
      },
      {
        heading: 'Faire Nutzung',
        body: [
          'Missbrauche das Angebot nicht: keine Angriffe auf die Sicherheit, kein massenhaftes Kopieren von Inhalten, kein Überlasten der Server, kein Umgehen von Limits, kein Weiterverkauf des Zugangs und keine rechtswidrigen oder schädlichen Inhalte im KI-Interview.',
          'Andernfalls können wir dein Konto einschränken oder schliessen. Ausser in schweren Fällen warnen wir dich vorher, und du kannst uns schreiben, wenn du glaubst, dass wir uns irren.',
        ],
      },
      {
        heading: 'Inhalte und Rechte',
        body: [
          'Lektionen, Texte, Gestaltung und Software gehören uns oder unseren Lizenzgebern. Du darfst sie auf deinen eigenen Geräten für dein eigenes Lernen nutzen. Du darfst sie nicht kopieren, veröffentlichen oder verkaufen.',
          'Die Rechte an dem, was du im KI-Interview schreibst, bleiben bei dir. Du erlaubst uns, es zu bearbeiten, um das Angebot zu erbringen (siehe Datenschutzerklärung).',
        ],
      },
      {
        heading: 'Verfügbarkeit und Änderungen',
        body: [
          'Wir bemühen uns, FinancePrep verfügbar zu halten, können aber keinen unterbrechungsfreien Betrieb garantieren. Zum Schutz des Angebots ist die Zahl der KI-Anfragen pro Person und Tag begrenzt. Wir können Funktionen ändern oder verbessern. Ist etwas, wofür du bezahlt hast, während eines laufenden Sprints längere Zeit nicht verfügbar, verlängern wir den Sprint oder unterstützen eine Rückerstattung.',
        ],
      },
      {
        heading: 'Haftung',
        body: [
          'Wir haften unbeschränkt bei Absicht und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit und überall dort, wo das Gesetz keine Beschränkung zulässt. Im Übrigen haften wir, soweit das Gesetz es erlaubt, nicht für leichte Fahrlässigkeit, nicht für indirekte Schäden und nicht für Entscheidungen, die du gestützt auf Inhalte der App oder KI-Feedback triffst. Zwingende Rechte von Konsumentinnen und Konsumenten in deinem Land bleiben unberührt.',
        ],
      },
      {
        heading: 'Wenn du die App aus dem App Store nutzt',
        body: [
          'Diese Bedingungen gelten zwischen dir und uns, nicht mit Apple. Für die App und ihre Inhalte sind allein wir verantwortlich.',
          'Du darfst die App auf Apple-Geräten nutzen, die dir gehören oder die du kontrollierst, so wie es die Nutzungsregeln des App Store erlauben, auch über die Familienfreigabe, sofern sie für diese App verfügbar ist.',
          'Support bekommst du von uns. Apple ist nicht zu Wartung oder Support verpflichtet. Erfüllt die App eine geltende Gewährleistung nicht, kannst du dich an Apple wenden, und Apple erstattet den Kaufpreis. Soweit das Gesetz es erlaubt, hat Apple keine weiteren Gewährleistungspflichten.',
          'Ansprüche zur App bearbeiten wir, nicht Apple: Produkthaftung, gesetzliche Anforderungen, Konsumentenschutz und Datenschutz sowie Ansprüche, dass die App Rechte anderer verletzt.',
          'Du bestätigst, dass du dich nicht in einem Land befindest, gegen das ein Embargo der US-Regierung besteht, und dass du auf keiner US-Liste verbotener oder eingeschränkter Parteien stehst.',
          'Apple und seine Tochtergesellschaften sind Drittbegünstigte dieser Bedingungen und dürfen sie dir gegenüber durchsetzen.',
        ],
      },
      {
        heading: 'Recht und Streitigkeiten',
        body: [
          `Es gilt Schweizer Recht. Zuständig sind die Gerichte in ${BUSINESS.venue}. Als Konsumentin oder Konsument behältst du den Schutz des zwingenden Rechts deines Wohnsitzlandes und kannst auch dort klagen.`,
          'Schreib uns zuerst, wenn es ein Problem gibt. Meistens finden wir eine Lösung. An Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle nehmen wir nur teil, wenn das Gesetz uns dazu verpflichtet.',
        ],
      },
      {
        heading: 'Änderungen dieser Bedingungen',
        body: [
          'Wir können diese Bedingungen anpassen, zum Beispiel wegen neuer Funktionen oder neuer Gesetze. Über erhebliche Änderungen informieren wir dich in der App oder per E-Mail, bevor sie gelten. Bist du nicht einverstanden, kannst du dein Konto löschen. Für einen bereits gekauften Sprint gelten die Bedingungen vom Zeitpunkt des Kaufs weiter.',
          'Ist ein Teil dieser Bedingungen ungültig, gilt der Rest trotzdem.',
        ],
      },
    ],
  },
};
