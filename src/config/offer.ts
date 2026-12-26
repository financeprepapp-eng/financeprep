// What we sell and what is free. Decided 2026-12-01 after the product review:
// one offer (4-week IB sprint, one-time) instead of Free/Plus/Pro. The tier code stays,
// switched off here, so it can come back without a rewrite.

export type OfferMode = 'sprint' | 'tiers';

export const OFFER = {
  mode: 'sprint' as OfferMode,
  /** Days of access one sprint purchase gives. */
  sprintDays: 28,
  /** Mock interviews included in one sprint. */
  sprintMocks: 5,
  /** Lessons a free user can finish (the diagnostic and the review queue are always free). */
  freeLessons: 1,
  /** Mock interviews a free user gets in total. */
  freeMocks: 1,
  /** Store product id of the sprint (non-renewing / non-consumable). Price comes from the store. */
  sprintProductId: 'financeprep_ib_sprint_4w',
  /** Postponed until the sprint has paying customers. */
  annualPlan: false,
  ads: false,
} as const;

export const sprintMode = OFFER.mode === 'sprint';

/**
 * True only in builds from the `testflight` profile in eas.json. Lifts the free-lesson limit
 * while RevenueCat has no key, because testers could not buy the sprint. With a key the paywall works as usual. Never ship it to the App Store.
 */
export const testBuild = process.env.EXPO_PUBLIC_TEST_BUILD === '1';
