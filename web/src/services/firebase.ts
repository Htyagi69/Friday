import { initializeApp } from "firebase/app";

import {
    getMessaging,
    getToken,
    onMessage,
    type MessagePayload,
    type Messaging
} from "firebase/messaging";

// Firebase configuration from Vite environment variables
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);

let messaging: Messaging | null = null;

function getFirebaseMessaging(): Messaging {
    if (!messaging) {
        messaging = getMessaging(app);
    }

    return messaging;
}

// Register service worker and wait until activated
async function registerServiceWorker(): Promise<ServiceWorkerRegistration> {
    const registration = await navigator.serviceWorker.register(
        "/firebase-messaging-sw.js"
    );

    return navigator.serviceWorker.ready;
}

// Text to speech
export function speak(text: string): void {
    if (!("speechSynthesis" in window)) {
        console.log("Speech synthesis not supported");
        return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = "en-IN";
    utterance.rate = 0.95;
    utterance.pitch = 0.85;
    utterance.volume = 1;

    window.speechSynthesis.speak(utterance);
}

// Initialize FCM and register device token
export async function initializeNotifications(): Promise<string | null> {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        console.log("Notifications are not supported");
        return null;
    }

    try {
        const registration = await registerServiceWorker();

        console.log("🔥 FCM Service Worker ACTIVATED");

        const permission = await Notification.requestPermission();

        console.log("Notification permission:", permission);

        if (permission !== "granted") {
            return null;
        }

        const messaging = getFirebaseMessaging();

        const token = await getToken(messaging, {
            vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
            serviceWorkerRegistration: registration
        });

        if (!token) {
            console.log("FCM token unavailable");
            return null;
        }

        const response = await fetch(
            `${import.meta.env.VITE_API_URL}/register-device`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ token })
            }
        );

        if (!response.ok) {
            throw new Error("Failed to register notification device");
        }

        console.log("FCM device registered");

        return token;

    } catch (error: unknown) {
        console.error("FCM initialization failed:", error);
        return null;
    }
}

// Listen for foreground notifications
export function listenForMessages(): () => void {
    const messaging = getFirebaseMessaging();

    return onMessage(messaging, (payload: MessagePayload) => {
        const title =
            payload.data?.title ||
            payload.notification?.title ||
            "Friday";

        const body =
            payload.data?.body ||
            payload.notification?.body ||
            "No body";

        if (Notification.permission === "granted") {
            new Notification(title, {
                body,
                icon: "/assets/Friday.png"
            });
        }

        speak(`${title}. ${body}`);
    });
}

// Test notification API
export async function testNotification(): Promise<void> {
    const response = await fetch(
        `${import.meta.env.VITE_API_URL}/test-notify`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        }
    );

    if (!response.ok) {
        throw new Error("Notification test failed");
    }
}
