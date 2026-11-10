export interface ClientToServerEvents {
    echo: (text: string, callback: (reply: string) => void) => void;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ServerToClientEvents {}
