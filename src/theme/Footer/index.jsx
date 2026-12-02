import React from 'react';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import { useVersions } from '@docusaurus/plugin-content-docs/client';
import { getDeveloperLinks } from '../../components/homepage/developerLinks.mjs';
import HomeFooter from '../../components/homepage/HomeFooter';

export default function FooterWrapper() {
  const { pathname } = useLocation();
  const current = useVersions('_data').find(
    (version) => version.name === 'current',
  );
  const developerLinks = getDeveloperLinks(
    current?.docs.map((doc) => doc.path) ?? [],
  );
  if (pathname === '/docs' || pathname.startsWith('/docs/')) {
    return (
      <footer className="docs-footer">
        <div className="docs-footer__inner">
          <Link to="/docs" className="docs-footer__brand">
            Intuition / Docs
          </Link>
          <div className="docs-footer__developers">
            <h2 className="docs-eyebrow">Developers</h2>
            <nav aria-label="Developer documentation">
              {developerLinks.map(({ name, href }) => (
                <Link key={href} to={href}>
                  {name}
                </Link>
              ))}
            </nav>
          </div>
          <nav aria-label="Documentation resources">
            <Link to="/docs/get-started/quickstart">Get started</Link>
            <Link to="/docs/agents">For AI agents</Link>
            <Link to="/docs/community">Community</Link>
            <a href="https://github.com/0xIntuition">GitHub ↗</a>
          </nav>
          <p>Built on trust. Open by design.</p>
        </div>
      </footer>
    );
  }
  return (
    <>
      <HomeFooter />
    </>
  );
}
