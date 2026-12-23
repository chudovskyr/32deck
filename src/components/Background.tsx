import { Warp } from '@paper-design/shaders-react';
import styles from './Background.module.css';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

function getCssColor(name: string) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

type Props = {
    paused: boolean;
};

export function Background({ paused }: Props) {
    return (
        <Warp
            className={styles.background}
            colors={[getCssColor('--color-bg'), getCssColor('--color-bg-secondary')]}
            speed={paused || prefersReducedMotion ? 0 : 0.5}
            scale={1.5}
            proportion={0}
            softness={0}
            distortion={0.2}
            swirl={0.6}
            swirlIterations={3}
            shapeScale={0.6}
            shape="stripes"
            rotation={45}
            minPixelRatio={1}
            maxPixelCount={isTouchDevice ? 1_000_000 : undefined}
        />
    );
}
