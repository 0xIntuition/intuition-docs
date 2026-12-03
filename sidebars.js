const category = (label, items, docId) => ({
  type: 'category',
  label,
  ...(docId ? { link: { type: 'doc', id: docId } } : {}),
  items,
});
const packages = (names) => names.map((name) => `reference/packages/${name}`);

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
module.exports = {
  docs: [
    'index',
    category(
      'Get started',
      [
        'get-started/quickstart',
        'get-started/first-write',
        'get-started/choose-packages',
        'get-started/versions',
        'get-started/migrate-from-v1',
      ],
      'get-started/how-it-fits',
    ),
    category(
      'AI agents',
      ['agents/docs-for-agents', 'agents/skills', 'agents/cli'],
      'agents/index',
    ),
    category(
      'Concepts',
      [
        category('Protocol primitives', [
          'concepts/atoms',
          'concepts/triples',
          'concepts/deterministic-ids',
          'concepts/vaults',
          'concepts/bonding-curves',
          'concepts/signals',
          'concepts/fees-and-rewards',
        ]),
        category('Identity', [
          'concepts/iid',
          'concepts/iid-schemes',
          'concepts/representation-profiles',
          'concepts/identity-ladder',
        ]),
        category('Meaning', [
          'concepts/classifications',
          'concepts/schema-org',
          'concepts/predicates',
          'concepts/iid-registry',
          'concepts/same-as',
        ]),
        category('Processing', [
          'concepts/atom-parsing',
          'concepts/atom-classification',
          'concepts/enrichment',
          'concepts/atom-runtime',
        ]),
        category('Data flow', [
          'concepts/protocol-writes',
          'concepts/indexing-and-querying',
        ]),
      ],
      'concepts/index',
    ),
    category(
      'Build',
      [
        category('Set up', ['build/install', 'build/connect']),
        category('Model data', [
          'build/derive-ids',
          'build/creation-profiles',
          'build/suggest-relationships',
          'build/link-identities',
        ]),
        category('Process atoms', [
          'build/parse-input',
          'build/classify-enrich',
          'build/atom-runtime',
        ]),
        category('Write on-chain', [
          'build/create-atoms',
          'build/create-triples',
          'build/deposit-redeem',
          'build/batch-writes',
          'build/fee-proxy',
          'build/action-plans',
        ]),
        category('Read the graph', ['build/read-with-sdk', 'build/query-core']),
        category('Apps', ['build/react', 'build/test-locally']),
      ],
      'build/index',
    ),
    category(
      'Examples',
      [
        'examples/atom-creation-form',
        'examples/predicate-picker',
        'examples/identity-linking',
        'examples/react-app',
        'examples/core-query-api',
        'examples/music-catalog',
      ],
      'examples/index',
    ),
    category(
      'Smart contracts',
      [
        category('Core protocol', [
          'contracts/multivault',
          'contracts/bonding-curves',
          'contracts/atom-wallets',
        ]),
        category('TRUST and rewards', [
          'contracts/trust-token',
          'contracts/trust-bonding',
          'contracts/emissions',
        ]),
        category('Periphery', ['contracts/fee-proxy'], 'contracts/periphery'),
        category('Governance and security', [
          'contracts/governance',
          'contracts/audits',
        ]),
        category('Integration reference', [
          'contracts/deployments',
          'contracts/configuration',
          'contracts/events-and-errors',
        ]),
      ],
      'contracts/index',
    ),
    category(
      'Intuition Identifier',
      [
        category('Specification', [
          'identifier/grammar',
          'identifier/identity-classes',
          'identifier/normalization',
          'identifier/gen1',
        ]),
        category('Registries', [
          'identifier/schemes',
          'identifier/entity-types',
        ]),
        category('Implement and contribute', [
          'identifier/conformance',
          'identifier/governance',
        ]),
      ],
      'identifier/index',
    ),
    category(
      'Reference',
      [
        category(
          'Packages by layer',
          [
            category(
              'Semantic layer',
              packages(['schema-org', 'classifications', 'predicates']),
            ),
            category(
              'Identity layer',
              packages([
                'iid-spec',
                'iid',
                'iid-registry',
                'iid-ladder',
                'ids',
              ]),
            ),
            category('Builder helpers', packages(['primitives'])),
            category('Pipeline runtime', packages(['pipeline-runtime'])),
            category(
              'Atom processing',
              packages([
                'atom-parser',
                'atom-classification',
                'atom-enrichment',
                'atom-runtime',
              ]),
            ),
            category('Application integration', packages(['sdk', 'cli'])),
            category(
              'Protocol plumbing',
              packages([
                'protocol',
                'deployments',
                'periphery',
                'curves',
                'react',
              ]),
            ),
          ],
          'reference/packages/index',
        ),
        category(
          'SDK API reference',
          [
            'reference/sdk/api',
            'reference/sdk/multivault',
            'reference/sdk/dynamic-fee-curve',
            'reference/sdk/fee-proxy',
            'reference/sdk/fee-proxy-builders',
            'reference/sdk/fee-proxy-affiliate-profile',
            'reference/sdk/fee-proxy-claim-refund-if-any',
            'reference/sdk/trust-bonding',
            'reference/sdk/portfolio',
            'reference/sdk/plans-multivault',
            'reference/sdk/plans-base',
            'reference/sdk/plans-dynamic-fee-curve',
            'reference/sdk/plans-fee-proxy',
            'reference/sdk/plans-trust-bonding',
            'reference/sdk/schema-create-agent-action-envelope',
            'reference/sdk/schema-resolve-agent-action-target',
            'reference/sdk/schema-types',
          ],
          'reference/sdk/index',
        ),
        category('Service APIs', [
          'reference/core-query-api',
          'reference/atom-services-api',
        ]),
        category(
          'Networks',
          ['reference/networks/faucet'],
          'reference/networks/index',
        ),
        'reference/predicates',
        'reference/compatibility',
        'reference/glossary',
      ],
      'reference/index',
    ),
    category(
      'Intuition Core',
      [
        'core/architecture',
        'core/packages',
        'core/local-devnet',
        'core/run-a-node',
        'core/configuration',
        'core/indexing-scope',
        'core/classification-plugin',
        'core/enrichment-plugin',
        'core/enrichment-providers',
        'core/releases',
        'core/troubleshooting',
      ],
      'core/index',
    ),
    category(
      'Community',
      [
        'community/ecosystem',
        'community/release-notes',
        'community/contributing',
      ],
      'community/index',
    ),
  ],
};
