import React, { type ReactNode } from 'react';
import DocSidebarItems from '@theme-original/DocSidebarItems';
import type { Props } from '@theme/DocSidebarItems';

export default function SidebarItems({
  items,
  level,
  ...props
}: Props): ReactNode {
  // Open section headings on first visit, while retaining native per-category
  // toggles and automatic expansion of the active page's nested groups.
  const sections =
    level === 1
      ? items.map((item) =>
          item.type === 'category' ? { ...item, collapsed: false } : item,
        )
      : items;
  return <DocSidebarItems {...props} level={level} items={sections} />;
}
