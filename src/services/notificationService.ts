export interface NotificationPreferences {
    email: boolean;
    push: boolean;
    transaction: boolean;
    taxDeadline: boolean;
}

export interface BrowserNotificationItem {
    id: string;
    title: string;
    message: string;
    link?: string;
}

export const defaultNotificationPreferences: NotificationPreferences = {
    email: false,
    push: false,
    transaction: true,
    taxDeadline: true,
};

export const getNotificationPreferences = (metadata: Record<string, any> | undefined): NotificationPreferences => {
    const saved = metadata?.notifications ?? {};

    return {
        email: false,
        push: saved.push ?? defaultNotificationPreferences.push,
        transaction: saved.transaction ?? defaultNotificationPreferences.transaction,
        taxDeadline: saved.taxDeadline ?? defaultNotificationPreferences.taxDeadline,
    };
};

export const requestBrowserNotificationPermission = async (): Promise<NotificationPermission | 'unsupported'> => {
    if (!('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    return Notification.requestPermission();
};

export const sendBrowserNotifications = (
    userId: string,
    items: BrowserNotificationItem[],
) => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    const today = new Date().toISOString().slice(0, 10);

    items.forEach((item) => {
        const storageKey = `ainance-notification:${userId}:${today}:${item.id}:${item.message}`;
        if (localStorage.getItem(storageKey)) return;

        const notification = new Notification(item.title, {
            body: item.message,
            icon: '/ainance-logo.png',
            tag: `ainance-${item.id}`,
        });

        notification.onclick = () => {
            window.focus();
            if (item.link) window.location.assign(item.link);
            notification.close();
        };

        localStorage.setItem(storageKey, new Date().toISOString());
    });
};
