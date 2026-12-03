import React from 'react';
import Link from '@docusaurus/Link';
import { LogoMark } from '@site/src/components/docs/LogoMark';

export default function NavbarLogo() {
  return (
    <Link
      to="/docs"
      className="navbar__brand docs-brand"
      aria-label="Intuition documentation home"
    >
      <LogoMark />
      <span>Intuition</span>
    </Link>
  );
}
