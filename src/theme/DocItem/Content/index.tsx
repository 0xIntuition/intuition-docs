import React, { type ReactNode } from 'react';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import Heading from '@theme/Heading';
import MDXContent from '@theme/MDXContent';
import type { Props } from '@theme/DocItem/Content';
import DocsHero from '@site/src/components/docs/DocsHero';
import PageActions from '@site/src/components/docs/PageActions';

export default function DocItemContent({ children }: Props): ReactNode {
  const { metadata, frontMatter, contentTitle } = useDoc();
  const syntheticTitle = !frontMatter.hide_title && contentTitle === undefined;
  return (
    <div className="theme-doc-markdown markdown">
      {syntheticTitle &&
        (metadata.id === 'index' ? (
          <DocsHero description={metadata.description} />
        ) : (
          <header className="docs-article-header">
            <Heading as="h1">{metadata.title}</Heading>
            <PageActions key={metadata.permalink} />
          </header>
        ))}
      {(!syntheticTitle || metadata.id === 'index') && (
        <PageActions key={metadata.permalink} />
      )}
      <MDXContent>{children}</MDXContent>
    </div>
  );
}
