import React, { type ReactNode } from 'react';
import clsx from 'clsx';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import DocItemPaginator from '@theme/DocItem/Paginator';
import DocVersionBanner from '@theme/DocVersionBanner';
import DocItemFooter from '@theme/DocItem/Footer';
import DocItemTOCMobile from '@theme/DocItem/TOC/Mobile';
import DocItemTOCDesktop from '@theme/DocItem/TOC/Desktop';
import DocItemContent from '@theme/DocItem/Content';
import DocBreadcrumbs from '@theme/DocBreadcrumbs';
import ContentVisibility from '@theme/ContentVisibility';
import type { Props } from '@theme/DocItem/Layout';

export default function DocItemLayout({ children }: Props): ReactNode {
  const { metadata, frontMatter, toc } = useDoc();
  const hasToc = !frontMatter.hide_table_of_contents && toc.length > 0;
  const home = metadata.id === 'index';
  return (
    <div className={clsx('docs-page', !hasToc && 'docs-page--no-toc')}>
      <div
        className={clsx(
          'docs-page__content',
          home && 'docs-page__content--home',
        )}
      >
        <ContentVisibility metadata={metadata} />
        <DocVersionBanner />
        <article>
          {!home && <DocBreadcrumbs />}
          {hasToc && <DocItemTOCMobile />}
          <DocItemContent>{children}</DocItemContent>
          <DocItemFooter />
        </article>
        <DocItemPaginator />
      </div>
      {hasToc && (
        <aside className="docs-page__toc" aria-label="On this page">
          <div className="docs-page__toc-sticky">
            <p className="docs-eyebrow">On this page</p>
            <DocItemTOCDesktop />
          </div>
        </aside>
      )}
    </div>
  );
}
