import type { ConnectionStatus } from '../hooks/useOnlineGame';
import styles from './ConnectionBanner.module.css';

type BannerStatus = Exclude<ConnectionStatus, 'replaced'>;

const MESSAGES: Record<BannerStatus, string> = {
    connecting: 'connecting...',
    reconnecting: 'reconnecting...',
    connected: 'connected!',
};

// always rendered, removing would skip the slide-out animation
export function ConnectionBanner({ status }: { status: BannerStatus }) {
    const isConnected = status === 'connected';

    return (
        <div role="status" className={styles.notification} data-connected={isConnected}>
            {!isConnected && <span className={styles.spinner} aria-hidden="true" />}
            <span key={status} className={styles.text}>
                {MESSAGES[status]}
                {status === 'connecting' && <span className={styles.hint}>(~30s)</span>}
            </span>
        </div>
    );
}
