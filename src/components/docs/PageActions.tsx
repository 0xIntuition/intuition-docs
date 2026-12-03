import React, { useEffect, useRef, useState } from 'react';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import DocVersionBadge from '@theme/DocVersionBadge';

export default function PageActions() {
  const { metadata } = useDoc();
  const url = `${metadata.permalink.replace(/\/$/, '')}.md`;
  const [status, setStatus] = useState<'idle' | 'loading' | 'copied' | 'error'>(
    'idle',
  );
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function copy() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setStatus('loading');
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (
        !response.ok ||
        response.headers.get('content-type')?.includes('text/html')
      ) {
        throw new Error('Markdown unavailable');
      }
      const markdown = await response.text();
      await navigator.clipboard.writeText(markdown);
      if (!controller.signal.aborted) setStatus('copied');
    } catch {
      if (!controller.signal.aborted) setStatus('error');
    }
  }

  return (
    <div className="docs-page-actions">
      <DocVersionBadge />
      <div className="docs-page-actions__buttons">
        <button
          type="button"
          className="docs-chip"
          onClick={copy}
          disabled={status === 'loading'}
          aria-busy={status === 'loading'}
        >
          {status === 'copied' ? 'Copied' : 'Copy Markdown'}
        </button>
        <a className="docs-chip" href={url} target="_blank" rel="noreferrer">
          View Markdown <span aria-hidden="true">↗</span>
        </a>
      </div>
      <span
        className={status === 'error' ? 'docs-copy-error' : 'sr-only'}
        role="status"
      >
        {status === 'error'
          ? 'Unable to copy. Open View Markdown to copy the page text.'
          : status === 'copied'
            ? 'Markdown copied to clipboard.'
            : ''}
      </span>
    </div>
  );
}
