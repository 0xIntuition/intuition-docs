import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import Head from '@docusaurus/Head';
import type { ReactNode } from 'react';

import { landingGateScript } from '@/components/onboarding/landing';
import { FilmPage } from '@/film-page';

/**
 * The root: the intro (the universe, then the onboarding film, from Learn)
 * on a first visit. Before it paints, the gate script sends a returning
 * visitor on to the docs. The script is inlined only in the page as served,
 * so it never runs again on a link within the site. See
 * `src/learn/components/onboarding/landing.ts`.
 */
export default function Home(): ReactNode {
  return (
    <>
      <Head>
        <title>Intuition</title>
        <meta name="description" content="Your data, made multiplayer." />
        {ExecutionEnvironment.canUseDOM ? null : (
          <script>{landingGateScript()}</script>
        )}
      </Head>
      <FilmPage />
      <noscript>
        <section aria-label="Intuition documentation">
          <h2>Intuition Documentation</h2>
          <p>
            Learn how to build with Intuition&apos;s decentralized knowledge
            graph and developer tools.
          </p>

          <nav aria-label="Documentation areas">
            <h3>Explore the documentation</h3>
            <ul>
              <li>
                <a href="/docs/get-started/how-it-fits">
                  See how Intuition fits together
                </a>
              </li>
              <li>
                <a href="/docs/agents">Build with AI agents</a>
              </li>
              <li>
                <a href="/docs/concepts">Explore the concepts</a>
              </li>
              <li>
                <a href="/docs/build">Browse build guides</a>
              </li>
              <li>
                <a href="/docs/examples">Browse worked examples</a>
              </li>
              <li>
                <a href="/docs/contracts">Explore the smart contracts</a>
              </li>
              <li>
                <a href="/docs/identifier">Read the Intuition Identifier</a>
              </li>
              <li>
                <a href="/docs/reference">Look up a reference</a>
              </li>
              <li>
                <a href="/docs/core">Run Intuition Core</a>
              </li>
              <li>
                <a href="/docs/community">Community and support</a>
              </li>
              <li>
                <a href="/docs/v1">V1 documentation</a>
              </li>
            </ul>
          </nav>

          <section aria-labelledby="llm-documentation">
            <h3 id="llm-documentation">Documentation for language models</h3>
            <ul>
              <li>
                <a href="/llms.txt">llms.txt</a> — a concise index of the V2
                documentation.
              </li>
              <li>
                <a href="/llms-full.txt">llms-full.txt</a> — the complete V2
                documentation in an LLM-friendly format.
              </li>
              <li>
                <a href="/docs/v1/llms.txt">V1 llms.txt</a> — an index of the V1
                documentation.
              </li>
            </ul>
          </section>
        </section>
      </noscript>
    </>
  );
}
