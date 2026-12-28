import { FLAGS } from '@/config/flags';
import { BUSINESS, LEGAL_UPDATED, MIN_ACCOUNT_AGE } from '@/config/legal';

import type { LegalDoc } from './types';

// Written from what the app actually does (see vault 08-Launch/Compliance-Audit.md).
// Update this text whenever data collection, a provider or a retention period changes.
export const privacy: LegalDoc = {
  id: 'privacy',
  title: 'Privacy Policy',
  updated: LEGAL_UPDATED,
  draft: true,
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
        '- You can use the app without an account. Then your progress stays on your device and is not sent to us.',
        '- With an account we store your email address, your learning progress and your AI mock interviews.',
        '- If you join the waitlist on our website, we store your email address to tell you about the launch.',
        '- We do not show ads, do not use analytics or tracking tools, do not record your screen and do not sell your data.',
        '- You can download a copy of your data and delete your account at any time in the app (Profile).',
      ],
    },
    {
      heading: 'Data stored only on your device',
      body: [
        'Your onboarding answers (goal, level, chosen paths, previous career, daily goal), your practice plan, progress, mistakes queue, language and reminder settings are saved on your device. Daily reminders are local notifications scheduled by your device; we do not receive a push token.',
        'During sign-up we ask for your year of birth to check the minimum age. It is checked on your device and not stored or sent anywhere.',
      ],
    },
    {
      heading: 'Data we process when you create an account',
      body: [
        '- Account data: email address and password. The password is stored only as a secure hash by our provider Supabase.',
        '- Learning progress: chosen paths, completed lessons with score and date, XP and streak.',
        '- AI mock interviews: the messages you write, the AI interviewer\'s replies, the score and the written feedback.',
        '- AI usage log: date, model, number of tokens and cost of each AI request, used to enforce limits and control costs.',
        ...(FLAGS.arena
          ? [
              '- Arena (weekly quizzes): your player name, which we choose at random, your figure, your results with answers and times, and the rewards you won. Other players see your player name, figure, points and prizes (with the quiz and week you won them in) only if you switch on "Show me in the ranking". Unusual results (for example answers that are faster than anyone can read) are marked automatically and stay out of the ranking until a person has checked them. Prize decisions are recorded; if you delete your account, your user id is removed from that record. Questions and answers are deleted 90 days after the week ends; results stay until you delete your account.',
            ]
          : []),
        '- Purchase status: whether you bought the sprint and until when it is active. Payment details are handled only by Apple or Google; we never see your card.',
        '- Technical data: when you use our servers, our providers process your IP address and device information in server logs for security and operation.',
        'Please do not write sensitive personal information (for example health data or details about other people) into the AI interview.',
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
        '- To email you about the launch if you joined the waitlist (your consent, GDPR Art. 6(1)(a)).',
        '- To provide the app, save your progress across devices and run AI mock interviews (performance of our contract with you, GDPR Art. 6(1)(b)).',
        '- To prevent abuse, keep the service secure and control AI costs (legitimate interest, GDPR Art. 6(1)(f)).',
        '- To keep purchase records where the law requires it (legal obligation, GDPR Art. 6(1)(c)).',
        'We do not use your data for advertising or profiling, and we do not make decisions about you that are based solely on automated processing with legal or similarly significant effects. The AI score is practice feedback only.',
      ],
    },
    {
      heading: 'Service providers',
      body: [
        'We use the following providers, who process data on our behalf under data processing agreements:',
        `- Supabase (database, waitlist, login, server functions, sign-up and password emails). Data region: ${BUSINESS.dataRegion}.`,
        '- Anthropic (Claude AI model), USA: receives your interview messages to generate replies and feedback. Under Anthropic\'s commercial terms, API data is not used to train its models.',
        '- RevenueCat, USA: manages in-app purchases. It receives an anonymous app user ID (your account ID when signed in), purchase receipts and basic device data.',
        '- Apple (App Store) and Google (Google Play): distribute the app and process payments under their own privacy policies.',
        'Some providers process data outside Switzerland and the EU/EEA, in particular in the USA. Transfers are based on the EU-U.S. and Swiss-U.S. Data Privacy Framework where the provider is certified, or on the standard contractual clauses approved by the European Commission and recognised by the Swiss FDPIC.',
      ],
    },
    {
      heading: 'How long we keep data',
      body: [
        'Account, progress and interview data are kept as long as your account exists. When you delete your account in the app, this data is deleted immediately from our database; backups at our provider are overwritten within [PLACEHOLDER: backup retention, e.g. 7 days].',
        'When you delete your account, AI usage logs are kept without any link to you (date, model, number of tokens and cost only), so we can control our costs. If you used a mock interview, we also keep a one-way hash of your email address together with the number of mock interviews used, for 12 months. It cannot be turned back into your address and is used only to stop the free mock interview from being claimed again with the same address.',
        'Purchase records are kept by Apple, Google and RevenueCat as long as the law requires.',
      ],
    },
    {
      heading: 'Your rights',
      body: [
        'You have the right to access, correct and delete your data, to receive a copy in a common format (data portability), to restrict or object to processing, and to withdraw consent where processing is based on consent.',
        '- Download your data: Profile > Download my data.',
        '- Delete your account and all server data: Profile > Delete account.',
        `- For everything else, email ${BUSINESS.email}. We answer within 30 days.`,
        'You can complain to a data protection authority: in Switzerland the Federal Data Protection and Information Commissioner (FDPIC, www.edoeb.admin.ch), in the EU the authority of your country of residence.',
      ],
    },
    {
      heading: 'Children',
      body: [
        `You must be at least ${MIN_ACCOUNT_AGE} years old to create an account. Younger people can use the lessons as a guest; their progress stays on their device and nothing is sent to us. If you believe a child under ${MIN_ACCOUNT_AGE} has created an account, contact us and we will delete it.`,
      ],
    },
    {
      heading: 'Security',
      body: [
        'Data is encrypted in transit (HTTPS). Every database table is protected so that each user can only read their own rows. AI keys are kept on our servers, never in the app.',
      ],
    },
    {
      heading: 'Changes',
      body: ['If we change this policy, we update the date above. If a change affects you significantly, we tell you in the app.'],
    },
  ],
};
