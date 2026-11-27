import type { ConnectionStatus } from '../hooks/useOnlineGame';
import styles from './ConnectionBanner.module.css';

type BannerStatus = Exclude<ConnectionStatus, 'replaced'>;

const MESSAGES: Record<BannerStatus, string> = {
    connecting: 'connecting to server...',
    reconnecting: 'reconnecting...',
    connected: 'connected!',
};

// always rendered, removing would skip the slide-out animation
export function ConnectionBanner({ status }: { status: BannerStatus }) {
    const isConnected = status === 'connected';

    return (
        <div role="status" className={styles.notification} data-connected={isConnected}>
            {!isConnected && <span className={styles.spinner} aria-hidden="true" />}
            {MESSAGES[status]}
        </div>
    );
}
