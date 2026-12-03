import React from 'react';

// Graph geometry from landing-ecosystem's docs hero, kept static for reading.
const nodes = [
  [80, 180],
  [180, 100],
  [210, 250],
  [320, 170],
  [140, 320],
  [470, 90],
  [520, 220],
  [640, 140],
  [610, 300],
  [740, 220],
  [860, 110],
  [900, 280],
  [1010, 180],
  [1120, 90],
  [1100, 300],
];
const edges = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [3, 5],
  [3, 6],
  [5, 6],
  [6, 7],
  [6, 8],
  [7, 9],
  [8, 9],
  [9, 10],
  [9, 11],
  [10, 12],
  [11, 12],
  [12, 13],
  [12, 14],
  [6, 11],
];

export default function DocsHero({ description }: { description: string }) {
  return (
    <header className="docs-hero">
      <svg
        className="docs-hero__graph"
        viewBox="0 0 1200 360"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <g stroke="currentColor" strokeWidth="1" opacity="0.3">
          {edges.map(([a, b], i) => (
            <line
              key={i}
              x1={nodes[a][0]}
              y1={nodes[a][1]}
              x2={nodes[b][0]}
              y2={nodes[b][1]}
            />
          ))}
        </g>
        <g fill="currentColor">
          {nodes.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 4 : 3} />
          ))}
        </g>
      </svg>
      <div className="docs-hero__content">
        <p className="docs-eyebrow">Intuition / Docs</p>
        <h1>
          Trust, <span>documented.</span>
        </h1>
        <p className="docs-hero__description">{description}</p>
      </div>
    </header>
  );
}
