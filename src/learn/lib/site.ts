/**
 * Where the onboarding is served: the film at the root, and the
 * documentation at the configured default version's route.
 *
 * The subdomain is `learn` because the whole site teaches Intuition, and the
 * root is the film, not documentation.
 */
import { defaultVersion } from '@site/docs-versions.config';

export const SITE_URL = 'https://learn.intuition.box';

/** The site's two pages: the film, at the root, and the docs. */
export const ROUTES = {
  play: '/',
  docs: defaultVersion.routeBase,
} as const;
