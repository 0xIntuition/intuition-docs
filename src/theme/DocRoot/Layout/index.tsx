import React, { useState, type ReactNode } from 'react';
import { useDocsSidebar } from '@docusaurus/plugin-content-docs/client';
import BackToTopButton from '@theme/BackToTopButton';
import Sidebar from '@theme/DocRoot/Layout/Sidebar';
import type { Props } from '@theme/DocRoot/Layout';

export default function DocRootLayout({ children }: Props): ReactNode {
  const sidebar = useDocsSidebar();
  const [hidden, setHidden] = useState(false);
  return (
    <div className="docs-shell">
      <BackToTopButton />
      <div className="docs-shell__rails">
        {sidebar && (
          <Sidebar
            sidebar={sidebar.items}
            hiddenSidebarContainer={hidden}
            setHiddenSidebarContainer={setHidden}
          />
        )}
        <main className="docs-main">{children}</main>
      </div>
    </div>
  );
}
