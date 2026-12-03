import React, { type ReactNode } from 'react';
import styles from './AgentPrompt.module.css';

type AgentPromptProps = {
  /** The outcome the prompt asks an agent to deliver, in sentence case. */
  goal: string;
  /** A fenced `text` code block holding the prompt itself. */
  children: ReactNode;
};

/**
 * A collapsed, copyable task brief for a coding agent. It stays closed by
 * default so the page's own steps remain the primary path. The fenced code
 * block inside supplies the copy button.
 */
export default function AgentPrompt({ goal, children }: AgentPromptProps) {
  return (
    <details className={styles.prompt} data-agent-prompt="">
      <summary className={styles.summary}>
        <span className={styles.text}>
          <span className={styles.label}>Prompt for your agent</span>
          <span className={styles.goal}>{goal}</span>
        </span>
        <svg
          className={styles.chevron}
          viewBox="0 0 16 16"
          width="16"
          height="16"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M6 3.5 10.5 8 6 12.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>
      <div className={styles.body}>
        {children}
        <p className={styles.note}>
          Paste this into your coding agent. It points the agent at the Markdown
          version of each page and leaves every signature to you.
        </p>
      </div>
    </details>
  );
}
