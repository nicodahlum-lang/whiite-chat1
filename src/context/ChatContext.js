"use client";

import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useAuth } from "./AuthContext";
import { uploadImage } from "@/lib/imageUpload";

const ChatContext = createContext();

// Optimized: Deduplicate messages helper
const dedupeMessages = (messages) => {
    const seen = new Set();
    return messages.filter(msg => {
        if (seen.has(msg.id)) return false;
        seen.add(msg.id);
        return true;
    });
};

export function ChatProvider({ children }) {
    const { user, profile, supabase } = useAuth();
    const [users, setUsers] = useState([]);
    const [activeRecipient, setActiveRecipient] = useState(null);
    const [messages, setMessages] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const [isLoading, setIsLoading] = useState(false);
    const [unreadCounts, setUnreadCounts] = useState({});
    const [typingUsers, setTypingUsers] = useState({});
    const [isUploading, setIsUploading] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);

    // Refs for cleanup
    const channelsRef = useRef([]);

    // Cleanup helper
    const cleanupChannels = useCallback(() => {
        channelsRef.current.forEach(channel => {
            if (supabase) supabase.removeChannel(channel);
        });
        channelsRef.current = [];
    }, [supabase]);

    // Fetch all users from database - optimized with caching
    useEffect(() => {
        if (!supabase || !user) return;

        const fetchUsers = async () => {
            const { data, error } = await supabase
                .from("profiles")
                .select("id, username, avatar_url, status, created_at")
                .neq("id", user.id)
                .order("username", { ascending: true });

            if (!error && data) {
                setUsers(data);
            }
        };

        fetchUsers();

        // Subscribe to new users with debounce
        const channel = supabase
            .channel("profiles-changes")
            .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
                fetchUsers();
            })
            .subscribe();

        channelsRef.current.push(channel);

        return () => {
            supabase.removeChannel(channel);
        };
    }, [supabase, user]);

    // Subscribe to messages for active conversation - optimized
    useEffect(() => {
        if (!supabase || !user || !activeRecipient) {
            setMessages([]);
            return;
        }

        setIsLoading(true);

        const fetchMessages = async () => {
            const { data, error } = await supabase
                .from("messages")
                .select("id, sender_id, recipient_id, content, created_at, read_at, image_url, reactions:message_reactions(emoji, user_id)")
                .or(`and(sender_id.eq.${user.id},recipient_id.eq.${activeRecipient.id}),and(sender_id.eq.${activeRecipient.id},recipient_id.eq.${user.id})`)
                .order("created_at", { ascending: true })
                .limit(100); // Limit for performance

            if (!error && data) {
                setMessages(data);
                // Mark messages as read
                markMessagesAsRead(activeRecipient.id);
            }
            setIsLoading(false);
        };

        fetchMessages();

        // Real-time subscription with optimistic updates
        const channelName = `chat:${[user.id, activeRecipient.id].sort().join("-")}`;
        const channel = supabase
            .channel(channelName)
            .on("postgres_changes", {
                event: "INSERT",
                schema: "public",
                table: "messages",
            }, (payload) => {
                const newMsg = payload.new;
                // Only add if relevant to this conversation
                if ((newMsg.sender_id === user.id && newMsg.recipient_id === activeRecipient.id) ||
                    (newMsg.sender_id === activeRecipient.id && newMsg.recipient_id === user.id)) {
                    // Fetch complete message with reactions
                    const fetchNewMsg = async () => {
                        const { data } = await supabase
                            .from("messages")
                            .select("*, reactions:message_reactions(emoji, user_id)")
                            .eq("id", newMsg.id)
                            .single();

                        if (data) {
                            setMessages(prev => dedupeMessages([...prev, data]));
                            if (data.sender_id !== user.id) {
                                markMessagesAsRead(activeRecipient.id);
                            }
                        }
                    };
                    fetchNewMsg();
                }
            })
            .on("postgres_changes", {
                event: "UPDATE",
                schema: "public",
                table: "messages",
            }, (payload) => {
                setMessages(prev => prev.map(msg => msg.id === payload.new.id ? { ...msg, ...payload.new } : msg));
            })
            .on("postgres_changes", {
                event: "DELETE",
                schema: "public",
                table: "messages",
            }, (payload) => {
                setMessages(prev => prev.filter(msg => msg.id !== payload.old.id));
            })
            .subscribe();

        // Subscribe to reactions
        const reactionChannel = supabase
            .channel(`reactions:${activeRecipient.id}`)
            .on("postgres_changes", {
                event: "*",
                schema: "public",
                table: "message_reactions",
            }, () => {
                // Refresh messages to get updated reactions
                // Ideally we'd just update the specific message in state, but this is simpler for now
                fetchMessages();
            })
            .subscribe();

        channelsRef.current.push(reactionChannel);

        channelsRef.current.push(channel);

        return () => {
            supabase.removeChannel(channel);
        };
    }, [supabase, user, activeRecipient]);

    // Mark messages as read
    const markMessagesAsRead = useCallback(async (senderId) => {
        if (!supabase || !user) return;

        await supabase
            .from("messages")
            .update({ read_at: new Date().toISOString() })
            .eq("sender_id", senderId)
            .eq("recipient_id", user.id)
            .is("read_at", null);

        // Update unread counts
        setUnreadCounts(prev => ({ ...prev, [senderId]: 0 }));
    }, [supabase, user]);

    // Global message listener for unread counts
    useEffect(() => {
        if (!supabase || !user) return;

        const channel = supabase
            .channel("global-messages")
            .on("postgres_changes", {
                event: "INSERT",
                schema: "public",
                table: "messages",
                filter: `recipient_id=eq.${user.id}`,
            }, (payload) => {
                const senderId = payload.new.sender_id;
                // Don't increment if we're already viewing this chat
                if (activeRecipient?.id !== senderId) {
                    setUnreadCounts(prev => ({
                        ...prev,
                        [senderId]: (prev[senderId] || 0) + 1
                    }));
                }
            })
            .subscribe();

        channelsRef.current.push(channel);

        return () => {
            supabase.removeChannel(channel);
        };
    }, [supabase, user, activeRecipient]);

    // Online presence tracking - optimized
    useEffect(() => {
        if (!supabase || !user) return;

        const channel = supabase.channel("online-users", {
            config: {
                presence: {
                    key: user.id,
                },
            },
        });

        channel
            .on("presence", { event: "sync" }, () => {
                const state = channel.presenceState();
                const online = new Set(Object.keys(state));
                setOnlineUsers(online);
            })
            .subscribe(async (status) => {
                if (status === "SUBSCRIBED") {
                    await channel.track({
                        user_id: user.id,
                        online_at: new Date().toISOString(),
                    });
                }
            });

        channelsRef.current.push(channel);

        return () => {
            supabase.removeChannel(channel);
        };
    }, [supabase, user]);

    // Send message with optimistic update
    const sendMessage = useCallback(async (recipientId, text) => {
        if (!text.trim() || !supabase || !user) return { success: false };

        // Optimistic update
        const optimisticId = `temp-${Date.now()}`;
        const optimisticMessage = {
            id: optimisticId,
            sender_id: user.id,
            recipient_id: recipientId,
            content: text.trim(),
            created_at: new Date().toISOString(),
            optimistic: true,
        };

        setMessages(prev => [...prev, optimisticMessage]);

        const { data, error } = await supabase.from("messages").insert({
            sender_id: user.id,
            recipient_id: recipientId,
            content: text.trim(),
        }).select().single();

        if (error) {
            console.error("Error sending message:", error);
            // Remove optimistic message on error
            setMessages(prev => prev.filter(m => m.id !== optimisticId));
            return { success: false, error };
        }

        // Replace optimistic message with real one
        setMessages(prev => prev.map(m => m.id === optimisticId ? data : m));
        return { success: true };
    }, [supabase, user]);

    // Send image message
    const sendImageMessage = useCallback(async (recipientId, file, caption = "") => {
        if (!supabase || !user || !file) return { success: false };

        setIsUploading(true);

        // Upload image
        const { url, error: uploadError } = await uploadImage(supabase, file, user.id);

        if (uploadError) {
            setIsUploading(false);
            return { success: false, error: uploadError };
        }

        // Create optimistic message
        const optimisticId = `temp-img-${Date.now()}`;
        const optimisticMessage = {
            id: optimisticId,
            sender_id: user.id,
            recipient_id: recipientId,
            content: caption,
            image_url: url,
            created_at: new Date().toISOString(),
            optimistic: true,
        };

        setMessages(prev => [...prev, optimisticMessage]);

        const { data, error } = await supabase.from("messages").insert({
            sender_id: user.id,
            recipient_id: recipientId,
            content: caption,
            image_url: url,
        }).select().single();

        setIsUploading(false);

        if (error) {
            setMessages(prev => prev.filter(m => m.id !== optimisticId));
            return { success: false, error };
        }

        setMessages(prev => prev.map(m => m.id === optimisticId ? data : m));
        return { success: true };
    }, [supabase, user]);

    // Set typing status
    const setTyping = useCallback(async (recipientId, isTyping) => {
        if (!supabase || !user) return;

        await supabase.from("typing_indicators").upsert({
            user_id: user.id,
            recipient_id: recipientId,
            is_typing: isTyping,
            updated_at: new Date().toISOString(),
        }, { onConflict: "user_id,recipient_id" });
    }, [supabase, user]);

    // Subscribe to typing indicators
    useEffect(() => {
        if (!supabase || !user) return;

        const channel = supabase
            .channel("typing-indicators")
            .on("postgres_changes", {
                event: "*",
                schema: "public",
                table: "typing_indicators",
                filter: `recipient_id=eq.${user.id}`,
            }, (payload) => {
                const { user_id, is_typing } = payload.new;
                setTypingUsers(prev => ({
                    ...prev,
                    [user_id]: is_typing,
                }));
            })
            .subscribe();

        channelsRef.current.push(channel);

        return () => {
            supabase.removeChannel(channel);
        };
    }, [supabase, user]);

    // Search messages
    const searchMessages = useCallback(async (query) => {
        if (!supabase || !user || !query.trim()) {
            setSearchResults([]);
            return;
        }

        setSearchQuery(query);

        const { data, error } = await supabase
            .from("messages")
            .select("*, sender:profiles!sender_id(username, avatar_url), recipient:profiles!recipient_id(username, avatar_url)")
            .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
            .ilike("content", `%${query}%`)
            .order("created_at", { ascending: false })
            .limit(50);

        if (!error && data) {
            setSearchResults(data);
        }
    }, [supabase, user]);

    // Clear search
    const clearSearch = useCallback(() => {
        setSearchQuery("");
        setSearchResults([]);
    }, []);

    // Add reaction
    const addReaction = useCallback(async (messageId, emoji) => {
        if (!supabase || !user) return;

        // Optimistic update
        setMessages(prev => prev.map(msg => {
            if (msg.id === messageId) {
                const existingReactions = msg.reactions || [];
                // Check if user already reacted with this emoji
                if (existingReactions.some(r => r.user_id === user.id && r.emoji === emoji)) {
                    return msg;
                }
                return {
                    ...msg,
                    reactions: [...existingReactions, { emoji, user_id: user.id }]
                };
            }
            return msg;
        }));

        const { error } = await supabase.from("message_reactions").insert({
            message_id: messageId,
            user_id: user.id,
            emoji
        });

        if (error) {
            console.error("Error adding reaction:", error);
            // Revert on error (could be handled better)
        }
    }, [supabase, user]);

    // Remove reaction
    const removeReaction = useCallback(async (messageId, emoji) => {
        if (!supabase || !user) return;

        // Optimistic update
        setMessages(prev => prev.map(msg => {
            if (msg.id === messageId) {
                return {
                    ...msg,
                    reactions: (msg.reactions || []).filter(r => !(r.user_id === user.id && r.emoji === emoji))
                };
            }
            return msg;
        }));

        await supabase.from("message_reactions").delete()
            .match({ message_id: messageId, user_id: user.id, emoji });
    }, [supabase, user]);

    // Edit Message
    const editMessage = useCallback(async (messageId, newContent) => {
        if (!supabase || !user) return;

        // Optimistic update
        setMessages(prev => prev.map(msg => msg.id === messageId ? { ...msg, content: newContent } : msg));

        const { error } = await supabase
            .from("messages")
            .update({ content: newContent })
            .eq("id", messageId);

        if (error) {
            console.error("Error editing message:", error);
            // Could revert logic here
        }
    }, [supabase, user]);

    // Delete Message
    const deleteMessage = useCallback(async (messageId) => {
        if (!supabase || !user) return;

        // Optimistic update
        setMessages(prev => prev.filter(msg => msg.id !== messageId));

        const { error } = await supabase
            .from("messages")
            .delete()
            .eq("id", messageId);

        if (error) {
            console.error("Error deleting message:", error);
        }
    }, [supabase, user]);

    // Update Profile
    const updateProfile = useCallback(async (updates) => {
        if (!supabase || !user) return { success: false, error: "Not authenticated" };

        try {
            const { error } = await supabase
                .from("profiles")
                .update(updates)
                .eq("id", user.id);

            if (error) throw error;
            return { success: true };
        } catch (error) {
            console.error("Error updating profile:", error);
            return { success: false, error: error.message };
        }
    }, [supabase, user]);

    // Get current user data - memoized
    const currentUser = useMemo(() => {
        if (!user || !profile) return null;
        return {
            id: user.id,
            name: profile.username || user.email?.split("@")[0],
            avatar: profile.avatar_url || "👤",
            role: profile.role || "user",
        };
    }, [user, profile]);

    // Memoized value
    const value = useMemo(() => ({
        currentUser,
        users,
        activeRecipient,
        setActiveRecipient,
        messages,
        sendMessage,
        sendImageMessage,
        onlineUsers,
        isLoading,
        isUploading,
        unreadCounts,
        markMessagesAsRead,
        typingUsers,
        setTyping,
        searchMessages,
        searchQuery,
        searchResults,
        clearSearch,
        addReaction,
        removeReaction,
        editMessage,
        deleteMessage,
        updateProfile,
    }), [currentUser, users, activeRecipient, messages, sendMessage, sendImageMessage, onlineUsers, isLoading, isUploading, unreadCounts, markMessagesAsRead, typingUsers, setTyping, searchMessages, searchQuery, searchResults, clearSearch, addReaction, removeReaction, editMessage, deleteMessage, updateProfile]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            cleanupChannels();
        };
    }, [cleanupChannels]);

    return (
        <ChatContext.Provider value={value}>
            {children}
        </ChatContext.Provider>
    );
}

export function useChat() {
    const context = useContext(ChatContext);
    if (!context) {
        throw new Error("useChat must be used within a ChatProvider");
    }
    return context;
}
