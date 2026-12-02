import React, { type ReactNode } from 'react';
import Content from '@theme/DocSidebar/Desktop/Content';
import type { Props } from '@theme/DocSidebar/Desktop';

export default function DocSidebarDesktop({ path, sidebar }: Props): ReactNode {
  return (
    <div className="docs-sidebar">
      <div className="docs-sidebar__tools">
        <button
          type="button"
          className="docs-search-trigger"
          onClick={() =>
            document.dispatchEvent(new Event('intuition:open-search'))
          }
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <span>Search docs</span>
          <kbd aria-hidden="true">⌘ K</kbd>
        </button>
      </div>
      <Content path={path} sidebar={sidebar} className="docs-sidebar__nav" />
    </div>
  );
}
