import styles from './WavingText.module.css';

type Props = {
    text: string;
    loop?: boolean;
};

// one span per letter, so each can wave with its own delay
export function WavingText({ text, loop = false }: Props) {
    return [...text].map((letter, i) => (
        <span
            key={i}
            className={styles.letter}
            data-loop={loop}
            style={{ animationDelay: `${i * 50}ms` }}
        >
            {letter}
        </span>
    ));
}
