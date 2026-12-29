import { FLAGS } from '@/config/flags';
import { BUSINESS, MIN_ACCOUNT_AGE } from '@/config/legal';

import type { LegalDoc } from './types';

// Written from what the app actually does (data map: docs/App-Privacy.md). Update both languages,
// the map and the store forms whenever data collection, a provider or a retention period changes.
export const privacy: LegalDoc = {
  en: {
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'Who is responsible',
        body: [
          `FinancePrep (the app and the website) is run by ${BUSINESS.name}, ${BUSINESS.street}, ${BUSINESS.town}, ${BUSINESS.country} ("we"). Contact for all privacy questions: ${BUSINESS.email}.`,
          'This policy follows the Swiss Federal Act on Data Protection (FADP) and, for users in the EU/EEA, the General Data Protection Regulation (GDPR).',
          `EU representative: ${BUSINESS.euRepresentative}.`,
        ],
      },
      {
        heading: 'Short version',
        body: [
          '- You can learn without an account. Then your progress stays on your device and is not sent to us.',
          '- With an account we store your email address, your learning progress and your AI mock interviews.',
          '- Your interview answers go to the AI provider Anthropic, but only after you allowed it in the app.',
          '- If you join the waitlist on our website, we store your email address to tell you about the launch.',
          '- No ads, no tracking, no sale of your data.',
          '- You can download your data and delete your account at any time in the app (Profile).',
        ],
      },
      {
        heading: 'Data stored only on your device',
        body: [
          'Your onboarding answers (goal, level, previous career, daily goal), the result of the entry test, your practice plan, the list of your mistakes, daily activity, and your settings for language, colors, sounds, vibration and reminders. With an account, only the learning progress listed below is also saved on our server.',
          'Daily reminders are notifications scheduled by your device itself. We do not receive a push token.',
          'During sign-up we ask for your year of birth to check the minimum age. It is checked on your device and not sent or stored. Our server only stores that you confirmed the minimum age, and when.',
          'In places with age laws for app stores (for example California, Texas or Brazil), and where you allow it, the App Store or Google Play tells the app your age range, such as "16 to 17". The app asks at every start and uses the answer only on your device to apply the minimum age. We do not store it or send it to our server.',
          'If you back up your device (for example with iCloud or Google), app data can be part of that backup. On an iPhone, your login can stay in the protected keychain after you remove the app. Sign out first if you do not want that.',
        ],
      },
      {
        heading: 'Data we process when you have an account',
        body: [
          '- Account: email address, password, time of sign-up and last sign-in, your confirmation of the minimum age, and the version of the terms you accepted. The password is stored only as a secure hash.',
          '- Learning progress: chosen paths, completed lessons with score and date, XP and streak.',
          '- AI mock interviews: your messages, the AI interviewer\'s replies, the score and the written feedback. Also your permission for the AI interview, with date and version.',
          ...(FLAGS.interviewV2
            ? ['- Internal interview notes: the AI\'s working notes on your answers and automatic safety flags (for example for abuse, a stated age below the minimum, or signs of distress). They are used to run the interview safely. The app does not show them; you can ask us for a copy.']
            : []),
          '- Reports of AI answers: if you report an answer or the feedback, we store your account, the interview, which answer it was, the reason and your optional note. A person on our side reads the report together with the reported text to check and improve the AI. Reports are deleted with your account or the interview and are not passed on.',
          '- AI usage log: date, model, number of tokens and cost of each AI request, used to enforce limits and control costs.',
          ...(FLAGS.arena
            ? [
                '- Arena (weekly quizzes): your player name, which we choose at random, your figure, your results with answers and times, and the rewards you won. Other players see your player name, figure, points and prizes (with the quiz and week you won them in) only if you switch on "Show me in the ranking". Unusual results (for example answers that are faster than anyone can read) are marked automatically and stay out of the ranking until a person has checked them. Prize decisions are recorded; if you delete your account, your user id is removed from that record. Questions and answers are deleted 90 days after the week ends; results stay until you delete your account.',
              ]
            : []),
          '- Purchase status: whether you bought the sprint, when it started and until when it is active. Payment details are handled only by Apple or Google; we never see your card.',
          '- Technical data: when you use our servers, IP address, time, device and browser information are recorded in server and login logs for security and operation. Login logs can also contain your email address.',
          '- Messages to us: if you write to us, we process your address and what you write in order to answer.',
          'We get this data from you, from your use of the app and, for purchases, from Apple or Google through RevenueCat. You do not have to give us any data, but without an email address there is no account and no AI interview.',
        ],
      },
      {
        heading: 'AI mock interviews',
        body: [
          'The interviewer is an AI, not a person. For each reply and for the final feedback, our server sends the messages of that interview, the chosen path, the number of the interview and the language to Anthropic, the provider of the Claude AI models. We do not send your name, email address or account number. Whatever you write in the chat yourself is sent.',
          'We ask for your permission before the first interview. You can withdraw it at any time in the profile under "Privacy & legal". Then no new interviews are possible until you allow it again; everything else keeps working. Earlier interviews stay in your account until you have them deleted.',
          'Under Anthropic\'s commercial terms, this data is not used to train its models. Anthropic normally deletes it within 30 days. It can keep content for up to 2 years if its safety systems flag a breach of its usage rules, or longer where the law requires it.',
          'The score is practice feedback only. We do not give it to employers, schools or recruiters and do not use it for any decision about you.',
          'Please do not write sensitive information (for example about your health) or details about other people into the interview.',
        ],
      },
      {
        heading: 'Waitlist on our website',
        body: [
          `If you join the waitlist, we store your email address, the language of the page, the date and time, and the version of the consent text you agreed to. You must be at least ${MIN_ACCOUNT_AGE} years old. We use the address only to email you about the launch of FinancePrep.`,
          `You can withdraw your consent at any time: use the unsubscribe link in the email or write to ${BUSINESS.email}. We then delete your entry. All other entries are deleted once the launch emails have been sent.`,
          'To stop spam, we also store the IP address of each sign-up attempt, separately from your email address. It is used only to count attempts within one hour and is deleted automatically with the next sign-up attempt after that hour.',
        ],
      },
      {
        heading: 'Why we process it (legal basis)',
        body: [
          '- To provide the app, save your progress, unlock purchases and run AI mock interviews (performance of our contract with you, GDPR Art. 6(1)(b)).',
          '- To send your interview answers to the AI provider: only with your permission in the app.',
          '- To email you about the launch if you joined the waitlist (your consent, GDPR Art. 6(1)(a)).',
          '- To prevent abuse, keep the service secure, check reported AI answers, answer questions and control AI costs (legitimate interest, GDPR Art. 6(1)(f)).',
          '- To keep records where the law requires it (legal obligation, GDPR Art. 6(1)(c)).',
          'We do not use your data for advertising. We make no decisions about you that are based solely on automated processing and have legal or similarly significant effects.',
        ],
      },
      {
        heading: 'Service providers and other countries',
        body: [
          'These providers process data for us:',
          `- Supabase (USA): database, waitlist, login, server functions, sign-up and password emails. The data is stored in: ${BUSINESS.dataRegion}.`,
          '- Anthropic (USA): AI replies and feedback, as described above.',
          '- RevenueCat (USA): manages in-app purchases. It is only active when you are signed in and receives your account number, purchase receipts and basic device data (for example system version, app version and country of the store). We see purchase statistics there.',
          `- Website hosting: ${BUSINESS.hosting}.`,
          'Apple (App Store) and Google (Google Play) distribute the app and process payments under their own responsibility and privacy policies.',
          'We share data with others only if the law obliges us to, or if needed to enforce our rights.',
          'Data can therefore be processed outside Switzerland and the EU/EEA, in particular in the USA. These transfers are protected by the standard contractual clauses of the European Commission, with the adjustments needed for Switzerland. Write to us if you want a copy.',
        ],
      },
      {
        heading: 'How long we keep data',
        body: [
          `Account, progress and interview data are kept as long as your account exists. When you delete your account in the app, they are deleted from our database at once. Backups are overwritten after: ${BUSINESS.backupRetention}. Server and login logs are deleted after: ${BUSINESS.logRetention}.`,
          'AI usage logs are then kept without any link to you (date, model, number of tokens and cost only), so we can control our costs.',
          'If you used a mock interview, we also keep a one-way code (keyed hash) made from your email address, the number of interviews used, the start of a bought sprint and the internal number of the deleted account. It is used only to stop free or paid interviews from being claimed again. We stop using it after 12 months and then delete it. For a bought sprint we also keep the number of interviews used together with the transaction number of the store, without your account, until 6 months after the last interview, so that moving a purchase to another account does not unlock new interviews.',
          'When you delete your account, we also ask RevenueCat to delete your customer record. Apple and Google keep purchase records as long as the law requires. Emails you send us are deleted when the matter is closed and no legal duty to keep them applies.',
        ],
      },
      {
        heading: 'Your rights',
        body: [
          'You have the right to access, correct and delete your data, to receive a copy in a common format (data portability), to restrict or object to processing, and to withdraw a consent or permission at any time. Withdrawal does not affect what happened before.',
          '- Download your data: Profile > Download my data.',
          '- Withdraw the permission for the AI interview: Profile > Privacy & legal.',
          '- Delete your account and its data: Profile > Delete account. Without the app: see the page "Delete your FinancePrep account" on our website.',
          `- For everything else, email ${BUSINESS.email}. We answer within 30 days. It is free.`,
          'You can complain to a data protection authority: in Switzerland the Federal Data Protection and Information Commissioner (FDPIC, www.edoeb.admin.ch), in the EU the authority of your country of residence.',
        ],
      },
      {
        heading: 'Children and teenagers',
        body: [
          `You must be at least ${MIN_ACCOUNT_AGE} years old to create an account or use the AI interview. Younger people can use the lessons as a guest; their progress stays on their device and nothing is sent to us. If you believe a child under ${MIN_ACCOUNT_AGE} has created an account, contact us and we will delete it.`,
          'The same protection applies to all users, including those under 18: no advertising, no tracking, no public profiles without your choice, and clear labels where an AI is speaking.',
        ],
      },
      {
        heading: 'Security',
        body: [
          'Data is encrypted in transit (HTTPS). Every database table with user data is protected so that each user can only read their own rows. Your login is kept in the protected storage of your phone. AI keys are kept on our servers, never in the app. No system is perfectly secure; if a breach puts you at high risk, we will inform you and the authority as the law requires.',
        ],
      },
      {
        heading: 'Changes',
        body: ['If we change this policy, we update the date above. If a change affects you significantly, we tell you in the app or by email. If we send your interview answers to a new AI provider, the app asks for your permission again.'],
      },
    ],
  },
  de: {
    title: 'Datenschutzerklärung',
    sections: [
      {
        heading: 'Wer verantwortlich ist',
        body: [
          `FinancePrep (App und Website) wird betrieben von ${BUSINESS.name}, ${BUSINESS.street}, ${BUSINESS.town}, ${BUSINESS.countryDe} («wir»). Kontakt für alle Fragen zum Datenschutz: ${BUSINESS.email}.`,
          'Diese Erklärung richtet sich nach dem Schweizer Datenschutzgesetz (DSG) und, für Personen in der EU und im EWR, nach der Datenschutz-Grundverordnung (DSGVO).',
          `Vertretung in der EU: ${BUSINESS.euRepresentative}.`,
        ],
      },
      {
        heading: 'Kurzfassung',
        body: [
          '- Du kannst ohne Konto lernen. Dann bleibt dein Fortschritt auf deinem Gerät und wird nicht an uns gesendet.',
          '- Mit Konto speichern wir deine E-Mail-Adresse, deinen Lernfortschritt und deine KI-Übungsinterviews.',
          '- Deine Antworten im Interview gehen an den KI-Anbieter Anthropic, aber erst, nachdem du es in der App erlaubt hast.',
          '- Wenn du dich auf der Website in die Warteliste einträgst, speichern wir deine E-Mail-Adresse, um dich über den Start zu informieren.',
          '- Keine Werbung, kein Tracking, kein Verkauf deiner Daten.',
          '- Du kannst deine Daten jederzeit in der App herunterladen und dein Konto löschen (Profil).',
        ],
      },
      {
        heading: 'Daten, die nur auf deinem Gerät liegen',
        body: [
          'Deine Antworten beim Einstieg (Ziel, Niveau, bisheriger Beruf, Tagesziel), das Ergebnis des Einstufungstests, dein Übungsplan, die Liste deiner Fehler, deine tägliche Aktivität und deine Einstellungen zu Sprache, Farben, Tönen, Vibration und Erinnerungen. Mit Konto wird nur der unten genannte Lernfortschritt zusätzlich auf unserem Server gespeichert.',
          'Tägliche Erinnerungen plant dein Gerät selbst. Wir erhalten keinen Push-Token.',
          'Beim Erstellen eines Kontos fragen wir nach deinem Geburtsjahr, um das Mindestalter zu prüfen. Das geschieht auf deinem Gerät; das Jahr wird nicht gesendet und nicht gespeichert. Unser Server speichert nur, dass und wann du das Mindestalter bestätigt hast.',
          'Wo es Altersgesetze für App-Stores gibt (zum Beispiel in Kalifornien, Texas oder Brasilien) und wo du es erlaubst, nennt der App Store oder Google Play der App deine Altersspanne, etwa «16 bis 17». Die App fragt bei jedem Start danach und nutzt die Antwort nur auf deinem Gerät, um das Mindestalter anzuwenden. Wir speichern sie nicht und senden sie nicht an unseren Server.',
          'Wenn du dein Gerät sicherst (zum Beispiel mit iCloud oder Google), können App-Daten Teil dieser Sicherung sein. Auf dem iPhone kann deine Anmeldung im geschützten Schlüsselbund bleiben, nachdem du die App entfernt hast. Melde dich vorher ab, wenn du das nicht möchtest.',
        ],
      },
      {
        heading: 'Daten, die wir mit einem Konto bearbeiten',
        body: [
          '- Konto: E-Mail-Adresse, Passwort, Zeitpunkt der Registrierung und der letzten Anmeldung, deine Bestätigung des Mindestalters und die Version der Nutzungsbedingungen, die du akzeptiert hast. Das Passwort wird nur als sicherer Hash gespeichert.',
          '- Lernfortschritt: gewählte Pfade, abgeschlossene Lektionen mit Ergebnis und Datum, XP und Streak.',
          '- KI-Übungsinterviews: deine Nachrichten, die Antworten des KI-Interviewers, die Bewertung und das schriftliche Feedback. Dazu deine Erlaubnis für das KI-Interview mit Datum und Version.',
          ...(FLAGS.interviewV2
            ? ['- Interne Interview-Notizen: Arbeitsnotizen der KI zu deinen Antworten und automatische Sicherheitshinweise (zum Beispiel bei Missbrauch, bei einem genannten Alter unter dem Mindestalter oder bei Anzeichen einer Notlage). Sie dienen dazu, das Interview sicher zu führen. Die App zeigt sie nicht an; du kannst bei uns eine Kopie verlangen.']
            : []),
          '- Meldungen von KI-Antworten: Wenn du eine Antwort oder das Feedback meldest, speichern wir dein Konto, das Interview, welche Antwort es war, den Grund und deine freiwillige Notiz. Ein Mensch bei uns liest die Meldung zusammen mit dem gemeldeten Text, um die KI zu prüfen und zu verbessern. Meldungen werden mit deinem Konto oder dem Interview gelöscht und nicht weitergegeben.',
          '- Protokoll der KI-Nutzung: Datum, Modell, Anzahl Tokens und Kosten jeder KI-Anfrage, um Limits durchzusetzen und Kosten zu kontrollieren.',
          ...(FLAGS.arena
            ? [
                '- Arena (wöchentliche Quiz): dein Spielername, den wir zufällig wählen, deine Figur, deine Ergebnisse mit Antworten und Zeiten und deine Preise. Andere sehen deinen Spielernamen, deine Figur, Punkte und Preise (mit Quiz und Woche) nur, wenn du «Mich in der Rangliste zeigen» einschaltest. Auffällige Ergebnisse (zum Beispiel Antworten, die schneller sind, als jemand lesen kann) werden automatisch markiert und bleiben aus der Rangliste, bis ein Mensch sie geprüft hat. Entscheide über Preise werden festgehalten; löschst du dein Konto, wird deine Nutzer-ID daraus entfernt. Fragen und Antworten werden 90 Tage nach Ende der Woche gelöscht; Ergebnisse bleiben, bis du dein Konto löschst.',
              ]
            : []),
          '- Kaufstatus: ob du den Sprint gekauft hast, wann er begonnen hat und bis wann er läuft. Zahlungsdaten bearbeiten nur Apple oder Google; wir sehen deine Karte nie.',
          '- Technische Daten: Wenn du unsere Server nutzt, werden IP-Adresse, Zeitpunkt sowie Geräte- und Browserangaben in Server- und Anmeldeprotokollen festgehalten, für Sicherheit und Betrieb. Anmeldeprotokolle können auch deine E-Mail-Adresse enthalten.',
          '- Nachrichten an uns: Wenn du uns schreibst, bearbeiten wir deine Adresse und deinen Text, um zu antworten.',
          'Wir erhalten diese Daten von dir, durch deine Nutzung der App und bei Käufen von Apple oder Google über RevenueCat. Du musst uns keine Daten geben, aber ohne E-Mail-Adresse gibt es kein Konto und kein KI-Interview.',
        ],
      },
      {
        heading: 'KI-Übungsinterviews',
        body: [
          'Der Interviewer ist eine KI, kein Mensch. Für jede Antwort und für das Feedback am Schluss sendet unser Server die Nachrichten dieses Interviews, den gewählten Pfad, die Nummer des Interviews und die Sprache an Anthropic, den Anbieter der Claude-KI-Modelle. Deinen Namen, deine E-Mail-Adresse und deine Kontonummer senden wir nicht. Was du selbst in den Chat schreibst, wird gesendet.',
          'Vor dem ersten Interview bitten wir dich um Erlaubnis. Du kannst sie jederzeit im Profil unter «Datenschutz & Rechtliches» zurückziehen. Dann sind keine neuen Interviews möglich, bis du es wieder erlaubst; alles andere funktioniert weiter. Frühere Interviews bleiben in deinem Konto, bis du sie löschen lässt.',
          'Nach den Geschäftsbedingungen von Anthropic werden diese Daten nicht zum Training der Modelle verwendet. Anthropic löscht sie normalerweise innert 30 Tagen. Inhalte können bis zu 2 Jahre aufbewahrt werden, wenn die Sicherheitssysteme einen Verstoss gegen die Nutzungsregeln melden, oder länger, wo das Gesetz es verlangt.',
          'Die Bewertung ist nur Feedback zum Üben. Wir geben sie nicht an Arbeitgeber, Schulen oder Recruiter weiter und treffen damit keine Entscheidungen über dich.',
          'Bitte schreibe keine heiklen Angaben (zum Beispiel zu deiner Gesundheit) und keine Angaben über andere Personen in das Interview.',
        ],
      },
      {
        heading: 'Warteliste auf unserer Website',
        body: [
          `Wenn du dich in die Warteliste einträgst, speichern wir deine E-Mail-Adresse, die Sprache der Seite, Datum und Uhrzeit und die Version des Einwilligungstexts, dem du zugestimmt hast. Du musst mindestens ${MIN_ACCOUNT_AGE} Jahre alt sein. Wir verwenden die Adresse nur, um dich per E-Mail über den Start von FinancePrep zu informieren.`,
          `Du kannst deine Einwilligung jederzeit widerrufen: über den Abmeldelink in der E-Mail oder mit einer Nachricht an ${BUSINESS.email}. Wir löschen dann deinen Eintrag. Alle übrigen Einträge werden gelöscht, sobald die E-Mails zum Start verschickt sind.`,
          'Gegen Spam speichern wir ausserdem die IP-Adresse jedes Eintragungsversuchs, getrennt von deiner E-Mail-Adresse. Sie dient nur dazu, Versuche innerhalb einer Stunde zu zählen, und wird beim nächsten Eintragungsversuch nach Ablauf dieser Stunde automatisch gelöscht.',
        ],
      },
      {
        heading: 'Warum wir Daten bearbeiten (Rechtsgrundlage)',
        body: [
          '- Um die App bereitzustellen, deinen Fortschritt zu speichern, Käufe freizuschalten und KI-Übungsinterviews durchzuführen (Erfüllung unseres Vertrags mit dir, Art. 6 Abs. 1 lit. b DSGVO).',
          '- Um deine Antworten im Interview an den KI-Anbieter zu senden: nur mit deiner Erlaubnis in der App.',
          '- Um dich über den Start zu informieren, wenn du dich in die Warteliste eingetragen hast (deine Einwilligung, Art. 6 Abs. 1 lit. a DSGVO).',
          '- Um Missbrauch zu verhindern, den Dienst zu schützen, gemeldete KI-Antworten zu prüfen, Fragen zu beantworten und KI-Kosten zu kontrollieren (berechtigtes Interesse, Art. 6 Abs. 1 lit. f DSGVO).',
          '- Um Unterlagen aufzubewahren, wo das Gesetz es verlangt (rechtliche Verpflichtung, Art. 6 Abs. 1 lit. c DSGVO).',
          'Wir verwenden deine Daten nicht für Werbung. Wir treffen keine Entscheidungen über dich, die ausschliesslich auf automatisierter Bearbeitung beruhen und rechtliche oder ähnlich erhebliche Folgen haben.',
        ],
      },
      {
        heading: 'Dienstleister und andere Länder',
        body: [
          'Diese Anbieter bearbeiten Daten für uns:',
          `- Supabase (USA): Datenbank, Warteliste, Anmeldung, Serverfunktionen, E-Mails zu Registrierung und Passwort. Speicherort der Daten: ${BUSINESS.dataRegion}.`,
          '- Anthropic (USA): Antworten und Feedback der KI, wie oben beschrieben.',
          '- RevenueCat (USA): verwaltet In-App-Käufe. Es ist nur aktiv, wenn du angemeldet bist, und erhält deine Kontonummer, Kaufbelege und einfache Gerätedaten (zum Beispiel Systemversion, App-Version und Land des Stores). Wir sehen dort Kaufstatistiken.',
          `- Hosting der Website: ${BUSINESS.hosting}.`,
          'Apple (App Store) und Google (Google Play) vertreiben die App und wickeln Zahlungen in eigener Verantwortung und nach ihren eigenen Datenschutzerklärungen ab.',
          'An andere geben wir Daten nur weiter, wenn das Gesetz uns dazu verpflichtet oder wenn es nötig ist, um unsere Rechte durchzusetzen.',
          'Daten können deshalb ausserhalb der Schweiz und der EU/des EWR bearbeitet werden, insbesondere in den USA. Diese Übermittlungen sind durch die Standardvertragsklauseln der Europäischen Kommission geschützt, mit den für die Schweiz nötigen Anpassungen. Schreib uns, wenn du eine Kopie möchtest.',
        ],
      },
      {
        heading: 'Wie lange wir Daten aufbewahren',
        body: [
          `Konto-, Fortschritts- und Interviewdaten bleiben gespeichert, solange dein Konto besteht. Löschst du dein Konto in der App, werden sie sofort aus unserer Datenbank gelöscht. Backups werden überschrieben nach: ${BUSINESS.backupRetention}. Server- und Anmeldeprotokolle werden gelöscht nach: ${BUSINESS.logRetention}.`,
          'Protokolle der KI-Nutzung behalten wir danach ohne Bezug zu dir (nur Datum, Modell, Anzahl Tokens und Kosten), um unsere Kosten zu kontrollieren.',
          'Falls du ein Übungsinterview genutzt hast, behalten wir ausserdem einen nicht umkehrbaren Code (Hash mit Schlüssel) aus deiner E-Mail-Adresse, die Anzahl genutzter Interviews, den Beginn eines gekauften Sprints und die interne Nummer des gelöschten Kontos. Das dient nur dazu, dass Gratis- oder bezahlte Interviews nicht mehrfach bezogen werden. Nach 12 Monaten verwenden wir den Eintrag nicht mehr und löschen ihn dann. Bei einem gekauften Sprint behalten wir ausserdem die Anzahl genutzter Interviews zusammen mit der Transaktionsnummer des Stores, ohne dein Konto, bis 6 Monate nach dem letzten Interview. So schaltet ein auf ein anderes Konto verschobener Kauf keine neuen Interviews frei.',
          'Löschst du dein Konto, beauftragen wir auch RevenueCat, deinen Kundeneintrag zu löschen. Apple und Google bewahren Kaufbelege so lange auf, wie das Gesetz es verlangt. E-Mails an uns löschen wir, wenn die Sache erledigt ist und keine gesetzliche Aufbewahrungspflicht besteht.',
        ],
      },
      {
        heading: 'Deine Rechte',
        body: [
          'Du hast das Recht auf Auskunft, Berichtigung und Löschung deiner Daten, auf eine Kopie in einem gängigen Format (Datenübertragbarkeit), auf Einschränkung der Bearbeitung und auf Widerspruch. Eine Einwilligung oder Erlaubnis kannst du jederzeit zurückziehen. Was vorher geschah, bleibt davon unberührt.',
          '- Daten herunterladen: Profil > Meine Daten herunterladen.',
          '- Erlaubnis für das KI-Interview zurückziehen: Profil > Datenschutz & Rechtliches.',
          '- Konto und Daten löschen: Profil > Konto löschen. Ohne App: siehe die Seite «FinancePrep-Konto löschen» auf unserer Website.',
          `- Für alles andere schreib an ${BUSINESS.email}. Wir antworten innert 30 Tagen. Das ist kostenlos.`,
          'Du kannst dich bei einer Datenschutzbehörde beschweren: in der Schweiz beim Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB, www.edoeb.admin.ch), in der EU bei der Behörde deines Wohnsitzlandes.',
        ],
      },
      {
        heading: 'Kinder und Jugendliche',
        body: [
          `Für ein Konto und das KI-Interview musst du mindestens ${MIN_ACCOUNT_AGE} Jahre alt sein. Jüngere können die Lektionen als Gast nutzen; ihr Fortschritt bleibt auf ihrem Gerät und nichts wird an uns gesendet. Wenn du glaubst, dass ein Kind unter ${MIN_ACCOUNT_AGE} ein Konto erstellt hat, melde dich bei uns, und wir löschen es.`,
          'Für alle gilt derselbe Schutz, auch für Personen unter 18: keine Werbung, kein Tracking, keine öffentlichen Profile ohne deine Wahl und klare Hinweise, wo eine KI spricht.',
        ],
      },
      {
        heading: 'Sicherheit',
        body: [
          'Daten werden verschlüsselt übertragen (HTTPS). Jede Datenbanktabelle mit Nutzerdaten ist so geschützt, dass alle nur ihre eigenen Einträge lesen können. Deine Anmeldung liegt im geschützten Speicher deines Telefons. KI-Schlüssel liegen auf unseren Servern, nie in der App. Kein System ist vollkommen sicher; bringt dich eine Datenpanne in ein hohes Risiko, informieren wir dich und die Behörde, wie es das Gesetz verlangt.',
        ],
      },
      {
        heading: 'Änderungen',
        body: ['Ändern wir diese Erklärung, passen wir das Datum oben an. Betrifft dich eine Änderung erheblich, informieren wir dich in der App oder per E-Mail. Senden wir deine Antworten im Interview an einen neuen KI-Anbieter, bittet dich die App erneut um Erlaubnis.'],
      },
    ],
  },
};
