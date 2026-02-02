"use client";

/**
 * Push Notification utility for Whiite Chat
 * Uses the Web Push API for browser notifications
 */

// Check if notifications are supported
export function isNotificationSupported() {
    return typeof window !== "undefined" && "Notification" in window;
}

// Check current permission status
export function getNotificationPermission() {
    if (!isNotificationSupported()) return "unsupported";
    return Notification.permission;
}

// Request notification permission
export async function requestNotificationPermission() {
    if (!isNotificationSupported()) {
        return { granted: false, reason: "Notifications not supported" };
    }

    if (Notification.permission === "granted") {
        return { granted: true };
    }

    if (Notification.permission === "denied") {
        return { granted: false, reason: "Notifications were denied" };
    }

    try {
        const permission = await Notification.requestPermission();
        return { granted: permission === "granted" };
    } catch (err) {
        return { granted: false, reason: err.message };
    }
}

// Show a notification
export function showNotification(title, options = {}) {
    if (!isNotificationSupported() || Notification.permission !== "granted") {
        return null;
    }

    const defaultOptions = {
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        vibrate: [100, 50, 100],
        requireInteraction: false,
        silent: false,
        ...options,
    };

    try {
        const notification = new Notification(title, defaultOptions);

        // Auto-close after 5 seconds
        setTimeout(() => {
            notification.close();
        }, 5000);

        return notification;
    } catch (err) {
        console.error("Failed to show notification:", err);
        return null;
    }
}

// Show message notification
export function showMessageNotification(senderName, message, onClick) {
    const notification = showNotification(`New message from ${senderName}`, {
        body: message.length > 100 ? message.substring(0, 100) + "..." : message,
        tag: "whiite-chat-message",
        renotify: true,
    });

    if (notification && onClick) {
        notification.onclick = () => {
            window.focus();
            onClick();
            notification.close();
        };
    }

    return notification;
}

// Play notification sound
export function playNotificationSound() {
    try {
        const audio = new Audio("/notification.mp3");
        audio.volume = 0.5;
        audio.play().catch(() => {
            // Autoplay might be blocked
        });
    } catch (err) {
        // Sound not available
    }
}
