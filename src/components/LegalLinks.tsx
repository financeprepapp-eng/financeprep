import { router } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';

import { Text } from '@/components/ui';
import type { LegalDocId } from '@/content/legal';
import { useT, type MessageKey } from '@/i18n';
import { colors, themed } from '@/theme';

/** The account deletion page is web only (see content/legal). */
type AppDoc = Exclude<LegalDocId, 'deletion'>;

export const LEGAL_LABEL: Record<AppDoc, MessageKey> = {
  privacy: 'legal.privacy',
  terms: 'legal.terms',
  refund: 'legal.refund',
  cookies: 'legal.cookies',
  imprint: 'legal.imprint',
};

export function openLegal(doc: AppDoc) {
  router.push({ pathname: '/legal/[doc]', params: { doc } });
}

/** Inline, tappable link to a legal text. Use inside a <Text>. */
export function LegalLink({ doc, label }: { doc: AppDoc; label?: string }) {
  const t = useT();
  return (
    <Text
      variant="caption"
      accessibilityRole="link"
      color={colors.primary}
      style={styles.link}
      onPress={() => openLegal(doc)}>
      {label ?? t(LEGAL_LABEL[doc])}
    </Text>
  );
}

/** A centred line of links, e.g. "Terms of Use · Privacy Policy · Refund Policy". */
export function LegalLinks({ docs, style }: { docs: AppDoc[]; style?: StyleProp<TextStyle> }) {
  return (
    <Text variant="caption" color={colors.textMuted} style={[styles.center, style]}>
      {docs.map((d, i) => (
        <Fragment key={d}>
          {i > 0 && '  ·  '}
          <LegalLink doc={d} />
        </Fragment>
      ))}
    </Text>
  );
}

/**
 * Sign-up notice: "By creating an account, you agree to the {terms} and confirm you have read the {privacy}."
 * The placeholders become links.
 */
export function AgreeNotice() {
  const t = useT();
  const parts = t('auth.agree').split(/(\{terms\}|\{privacy\})/);
  return (
    <Text variant="caption" color={colors.textMuted} style={styles.center}>
      {parts.map((p, i) =>
        p === '{terms}' ? <LegalLink key={i} doc="terms" /> : p === '{privacy}' ? <LegalLink key={i} doc="privacy" /> : p
      )}
    </Text>
  );
}

const styles = themed(() =>
  StyleSheet.create({
  center: { textAlign: 'center' },
  link: { textDecorationLine: 'underline' },
})
);
