"use client";

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";

const ChatContext = createContext();

const MOCK_USERS = [
    { id: "user-1", name: "Alice", threemaId: "E5K9X2A", verificationLevel: 3, role: "buyer", avatar: "👩‍💼" },
    { id: "user-2", name: "Bob", threemaId: "P9L2M4Z", verificationLevel: 2, role: "supplier", avatar: "👨‍🏭" },
    { id: "user-3", name: "Support", threemaId: "SUPPORT", verificationLevel: 3, role: "support", avatar: "🎧" },
];

export function ChatProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(MOCK_USERS[0]);
    const [conversations, setConversations] = useState({});
    const [activeRecipient, setActiveRecipient] = useState(null);

    // Load from local storage on mount
    useEffect(() => {
        const saved = localStorage.getItem("whiite_chat_conversations");
        if (saved) {
            setConversations(JSON.parse(saved));
        }
    }, []);

    // Save to local storage on change
    useEffect(() => {
        localStorage.setItem("whiite_chat_conversations", JSON.stringify(conversations));
    }, [conversations]);

    const sendMessage = useCallback((recipientId, text) => {
        if (!text.trim()) return;

        const message = {
            id: Date.now().toString(),
            senderId: currentUser.id,
            text,
            timestamp: new Date().toISOString(),
        };

        setConversations((prev) => {
            const participants = [currentUser.id, recipientId].sort();
            const conversationId = participants.join("-");

            const existingMessages = prev[conversationId] || [];

            return {
                ...prev,
                [conversationId]: [...existingMessages, message],
            };
        });
    }, [currentUser.id]);

    const getMessages = useCallback((recipientId) => {
        if (!recipientId) return [];
        const participants = [currentUser.id, recipientId].sort();
        const conversationId = participants.join("-");
        return conversations[conversationId] || [];
    }, [currentUser.id, conversations]);

    const value = useMemo(() => ({
        currentUser,
        setCurrentUser,
        users: MOCK_USERS,
        sendMessage,
        getMessages,
        activeRecipient,
        setActiveRecipient
    }), [currentUser, sendMessage, getMessages, activeRecipient]);

    return (
        <ChatContext.Provider value={value}>
            {children}
        </ChatContext.Provider>
    );
}

export function useChat() {
    return useContext(ChatContext);
}
