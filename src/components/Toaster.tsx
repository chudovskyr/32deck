import { Toaster as SonnerToaster } from 'sonner';
import styles from './Toaster.module.css';

export function Toaster() {
    return (
        <SonnerToaster
            position="top-center"
            toastOptions={{
                unstyled: true,
                classNames: {
                    toast: styles.toast,
                    icon: styles.icon,
                },
            }}
        />
    );
}
