import { landingGateScript } from '@/components/onboarding/landing';

/*
 * The intro's gate runs before the root paints. It sends a returning
 * visitor on to the docs, records a first visit, handles `?intro=replay`,
 * and marks the universe to play. The built site inlines it in the root page
 * as served (`src/pages/index.tsx`). The dev server serves no page ahead, so
 * here it runs once, as the app starts, before the film renders. The script
 * itself acts only on the root.
 */
if (process.env.NODE_ENV === 'development' && typeof document !== 'undefined') {
  const script = document.createElement('script');
  script.textContent = landingGateScript();
  document.head.append(script);
}
