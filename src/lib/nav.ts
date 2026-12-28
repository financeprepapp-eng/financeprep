import { router, type Href } from 'expo-router';

/**
 * Opens `href` as the only screen. Welcome and sign-up open the next step with push, so a plain
 * replace would leave them under the app: back from the Learn tab then showed Welcome again.
 */
export function replaceAll(href: Href) {
  if (router.canGoBack()) router.dismissAll();
  router.replace(href);
}

/** Back, or to `fallback` when the screen was opened by a link and has nothing under it. */
export function goBack(fallback: Href = '/learn') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
