import GitHubLogo from '../assets/github.svg?react';
import styles from './GitHubLink.module.css';

type Props = {
    className?: string;
};

export function GitHubLink({ className }: Props) {
    return (
        <a
            className={`${styles.link} ${className ?? ''}`}
            href="https://github.com/chudovskyr/32deck"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
        >
            <GitHubLogo className={styles.logo} aria-hidden="true" />
        </a>
    );
}
