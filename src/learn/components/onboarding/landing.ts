/**
 * Whether this browser has seen the intro. The root plays the intro (the
 * universe, then the film) on a first visit only. From then on, opening the
 * root goes straight to the docs.
 *
 * - The first open of the root records the visit, before the page paints
 *   (`landingGateScript`). Leaving early still counts as seen.
 * - "Play" in the universe, and "Skip to docs" or "Start building" in the
 *   film, record how the visitor went on. Any recorded value counts as seen.
 * - "Replay intro" in the docs footer links to `/?intro=replay`. The gate
 *   forgets the visit and plays the universe again, as on a first visit.
 *
 * It is kept in this browser's localStorage and read by a small script that
 * runs before the root paints, so a returning visitor never sees the film
 * flash by on the way to the docs.
 */

import { ROUTES } from '@/lib/site';

export const LANDING_KEY = 'intuition:landing';

/** The address's parameter that names the film's beat to open on. */
export const BEAT_PARAM = 'step';

/** The address's parameter that replays the intro: `/?intro=replay`. */
export const REPLAY_PARAM = 'intro';

/** The link that forgets the visit and plays the intro again. */
export const REPLAY_HREF = `${ROUTES.play}?${REPLAY_PARAM}=replay`;

/**
 * How a visitor went on: `seen` as the root first opens, `film` past the
 * universe, or `docs` on to the documentation.
 */
export type Landing = 'seen' | 'film' | 'docs';

/** Every landing, for the gate to tell one stored from anything else. */
const LANDINGS: readonly Landing[] = ['seen', 'film', 'docs'];

/** Remembers how the visitor went on past the intro. */
export function rememberLanding(landing: Landing): void {
  try {
    window.localStorage.setItem(LANDING_KEY, landing);
  } catch {
    // Storage can be off: a private window, or site data blocked. Then the
    // site forgets, and plays the intro again on the next visit, which is
    // all there is to recover.
  }
}

/** Forgets the visit, so the root plays the intro again. */
export function forgetLanding(): void {
  try {
    window.localStorage.removeItem(LANDING_KEY);
  } catch {
    // Storage can be off, and then there was nothing remembered to forget.
  }
}

/**
 * The script that runs before the root paints. It is inlined in the head of
 * the built root page (`src/pages/index.tsx`), and in development it is
 * injected once as the app starts (`landing-gate.ts`). It acts only on the
 * root.
 *
 * 1. `?intro=replay` forgets the visit and drops the parameter from the
 *    address, so the intro plays as on a first visit.
 * 2. A visitor who has seen the intro goes on to the docs. That happens only
 *    when the site is opened: a link from elsewhere, a bookmark, or a typed
 *    address. It does not happen on a reload, Back or Forward, a link from
 *    within the site, or a shared link to a beat of the film (`?step=`).
 * 3. On a first visit, the gate records the visit and marks <html>
 *    `data-entrance="welcome"` for the universe to play (`entrance.tsx`).
 *    It skips the universe when the address opens on a beat of the film,
 *    the reader asked for reduced motion, or the browser has no WebGL 2.
 *
 * Anything that fails, storage among it, leaves the film on screen.
 */
export function landingGateScript(): string {
  return `(function () {
  if (location.pathname !== ${JSON.stringify(ROUTES.play)}) return;
  var params = new URLSearchParams(location.search);
  var isReplay = params.get(${JSON.stringify(REPLAY_PARAM)}) === 'replay';
  if (isReplay) {
    try {
      localStorage.removeItem(${JSON.stringify(LANDING_KEY)});
    } catch (error) {}
    try {
      params.delete(${JSON.stringify(REPLAY_PARAM)});
      var search = params.toString();
      history.replaceState(history.state, '', location.pathname + (search ? '?' + search : '') + location.hash);
    } catch (error) {}
  }
  var stored = null;
  try {
    stored = localStorage.getItem(${JSON.stringify(LANDING_KEY)});
  } catch (error) {}
  var isSeen = ${JSON.stringify(LANDINGS)}.indexOf(stored) !== -1;
  var isBeat = params.has(${JSON.stringify(BEAT_PARAM)});
  try {
    var entry = performance.getEntriesByType('navigation')[0];
    var isOpened = (entry === undefined || entry.type === 'navigate')
      && (document.referrer === '' || new URL(document.referrer).origin !== location.origin);
    if (isSeen && isOpened && !isReplay && !isBeat) {
      location.replace(${JSON.stringify(ROUTES.docs)});
      return;
    }
  } catch (error) {}
  if (isSeen) return;
  try {
    localStorage.setItem(${JSON.stringify(LANDING_KEY)}, 'seen');
  } catch (error) {}
  try {
    if (isBeat) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof WebGL2RenderingContext === 'undefined') return;
    document.documentElement.dataset.entrance = 'welcome';
  } catch (error) {}
})();
`;
}
