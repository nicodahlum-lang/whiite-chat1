"use client";

import { useChat } from "@/context/ChatContext";
import { useAuth } from "@/context/AuthContext";
import { Search, LogOut, Settings, Users, Bell, BellOff, X, MessageSquare, Sun, Moon, Edit2 } from "lucide-react";
import React, { useMemo, useState, useCallback, useEffect } from "react";
import { isNotificationSupported, getNotificationPermission, requestNotificationPermission } from "@/lib/notifications";
import ProfileModal from "./ProfileModal";

// Optimized ChatListItem with unread badge
const ChatListItem = React.memo(({ user, isActive, isOnline, unreadCount, onClick }) => {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 mb-1 ${isActive
                ? "bg-purple-500/20 border border-purple-500/30"
                : "hover:bg-accent/30"
                }`}
        >
            <div className="relative flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-xl border border-border/50 overflow-hidden">
                    {user.avatar_url ? (
                        <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                        <span>👤</span>
                    )}
                </div>
                {/* Online Indicator */}
                <div className={`absolute bottom-0 right-0 w-3 h-3 ${isOnline ? "bg-green-500" : "bg-gray-500"} border-2 border-background rounded-full transition-colors duration-300`} />
            </div>

            <div className="flex-1 min-w-0 text-left">
                <div className="flex items-center justify-between mb-0.5">
                    <span className="font-semibold text-sm truncate">
                        {user.username || "User"}
                    </span>
                    {unreadCount > 0 && (
                        <span className="bg-purple-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </div>
                <p className="text-xs text-muted-foreground truncate">
                    {isOnline ? (
                        <span className="text-green-400">Online</span>
                    ) : (
                        user.status || "Offline"
                    )}
                </p>
            </div>
        </button>
    );
});

ChatListItem.displayName = "ChatListItem";

export default function ChatSidebar() {
    const { users, activeRecipient, setActiveRecipient, currentUser, onlineUsers, unreadCounts, searchMessages, searchResults, searchQuery: globalSearchQuery, clearSearch } = useChat();
    const { signOut, profile } = useAuth();
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearchingMessages, setIsSearchingMessages] = useState(false);
    const [notificationPermission, setNotificationPermission] = useState("default");
    const [theme, setTheme] = useState("dark");
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

    // Check notification permission on mount and set theme
    useEffect(() => {
        if (isNotificationSupported()) {
            setNotificationPermission(getNotificationPermission());
        }

        // Check saved theme or system preference
        const savedTheme = localStorage.getItem("theme");
        if (savedTheme === "light") {
            setTheme("light");
            document.documentElement.classList.add("light");
        }
    }, []);

    // Handle theme toggle
    const handleThemeToggle = useCallback(() => {
        setTheme(prev => {
            const newTheme = prev === "dark" ? "light" : "dark";
            if (newTheme === "light") {
                document.documentElement.classList.add("light");
                localStorage.setItem("theme", "light");
            } else {
                document.documentElement.classList.remove("light");
                localStorage.setItem("theme", "dark");
            }
            return newTheme;
        });
    }, []);

    // Handle notification toggle
    const handleNotificationToggle = useCallback(async () => {
        if (notificationPermission === "granted") {
            // Can't revoke, just inform user
            alert("To disable notifications, use your browser settings.");
            return;
        }
        const { granted } = await requestNotificationPermission();
        setNotificationPermission(granted ? "granted" : "denied");
    }, [notificationPermission]);

    // Handle search toggle
    const handleSearchToggle = useCallback(() => {
        setIsSearchingMessages(prev => !prev);
        if (isSearchingMessages) {
            clearSearch();
            setSearchQuery("");
        }
    }, [isSearchingMessages, clearSearch]);

    // Handle search input
    const handleSearchChange = useCallback((e) => {
        const value = e.target.value;
        setSearchQuery(value);
        if (isSearchingMessages && value.trim()) {
            searchMessages(value);
        }
    }, [isSearchingMessages, searchMessages]);

    // Filter users by search - memoized
    const filteredUsers = useMemo(() => {
        if (!searchQuery.trim() || isSearchingMessages) return users;
        const query = searchQuery.toLowerCase();
        return users.filter(u =>
            u.username?.toLowerCase().includes(query) ||
            u.status?.toLowerCase().includes(query)
        );
    }, [users, searchQuery, isSearchingMessages]);

    // Sort by online status and unread count
    const sortedUsers = useMemo(() => {
        return [...filteredUsers].sort((a, b) => {
            // Unread messages first
            const unreadA = unreadCounts[a.id] || 0;
            const unreadB = unreadCounts[b.id] || 0;
            if (unreadA !== unreadB) return unreadB - unreadA;

            // Then online status
            const onlineA = onlineUsers.has(a.id) ? 1 : 0;
            const onlineB = onlineUsers.has(b.id) ? 1 : 0;
            if (onlineA !== onlineB) return onlineB - onlineA;

            // Then alphabetically
            return (a.username || "").localeCompare(b.username || "");
        });
    }, [filteredUsers, onlineUsers, unreadCounts]);

    const handleSignOut = useCallback(() => {
        signOut();
    }, [signOut]);

    const handleSelectRecipient = useCallback((user) => {
        setActiveRecipient(user);
        setIsSearchingMessages(false);
        clearSearch();
    }, [setActiveRecipient, clearSearch]);

    const totalUnread = useMemo(() => {
        return Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);
    }, [unreadCounts]);

    return (
        <div className="w-80 lg:w-96 border-r border-border bg-background/95 backdrop-blur-sm flex flex-col h-full z-20">
            <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
            {/* Header */}
            <div className="p-4 flex items-center justify-between sticky top-0 bg-background/95 backdrop-blur z-10 border-b border-border/50">
                <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setIsProfileModalOpen(true)}>
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center overflow-hidden shadow-lg relative">
                        {profile?.avatar_url ? (
                            <img src={profile.avatar_url} alt="You" className="w-full h-full object-cover" />
                        ) : (
                            <span className="text-white text-lg">👤</span>
                        )}
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Edit2 size={14} className="text-white" />
                        </div>
                    </div>
                    <div>
                        <h1 className="text-base font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent group-hover:opacity-80 transition-opacity">
                            {profile?.username || "Whiite Chat"}
                        </h1>
                        <div className="flex items-center gap-1">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                            <p className="text-[10px] text-green-400">Online</p>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={handleThemeToggle}
                        className="p-2 rounded-full transition-colors text-muted-foreground hover:text-foreground"
                        title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                    >
                        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                    </button>
                    <button
                        onClick={handleNotificationToggle}
                        className={`p-2 rounded-full transition-colors ${notificationPermission === "granted" ? "text-purple-400 hover:text-purple-300" : "text-muted-foreground hover:text-foreground"}`}
                        title={notificationPermission === "granted" ? "Notifications enabled" : "Enable notifications"}
                    >
                        {notificationPermission === "granted" ? <Bell size={18} /> : <BellOff size={18} />}
                    </button>
                    <button
                        onClick={handleSearchToggle}
                        className={`p-2 rounded-full transition-colors ${isSearchingMessages ? "text-purple-400 bg-purple-500/10" : "text-muted-foreground hover:text-foreground"}`}
                        title={isSearchingMessages ? "Close message search" : "Search messages"}
                    >
                        <MessageSquare size={18} />
                    </button>
                    <button
                        onClick={handleSignOut}
                        className="hover:bg-destructive/10 p-2 rounded-full transition-colors text-muted-foreground hover:text-destructive"
                        title="Sign Out"
                    >
                        <LogOut size={18} />
                    </button>
                </div>
            </div>

            {/* Search Bar */}
            <div className="px-3 py-2">
                <div className={`bg-muted/50 rounded-lg flex items-center px-3 py-2 gap-2 focus-within:ring-2 transition-all ${isSearchingMessages ? "focus-within:ring-pink-500/30 border border-pink-500/30" : "focus-within:ring-purple-500/30"}`}>
                    {isSearchingMessages ? (
                        <MessageSquare size={16} className="text-pink-400 flex-shrink-0" />
                    ) : (
                        <Search size={16} className="text-muted-foreground flex-shrink-0" />
                    )}
                    <input
                        type="text"
                        placeholder={isSearchingMessages ? "Search messages..." : "Search contacts..."}
                        value={searchQuery}
                        onChange={handleSearchChange}
                        className="bg-transparent text-sm w-full focus:outline-none placeholder:text-muted-foreground/70"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => { setSearchQuery(""); clearSearch(); }}
                            className="text-muted-foreground hover:text-foreground"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>

            {/* Message Search Results */}
            {isSearchingMessages && searchResults.length > 0 && (
                <div className="px-3 pb-2">
                    <div className="bg-muted/30 rounded-lg p-2 max-h-48 overflow-y-auto">
                        <p className="text-[10px] uppercase text-muted-foreground font-semibold mb-2 px-2">
                            {searchResults.length} message{searchResults.length !== 1 ? "s" : ""} found
                        </p>
                        {searchResults.slice(0, 10).map(result => (
                            <button
                                key={result.id}
                                onClick={() => {
                                    const otherUser = result.sender_id === currentUser?.id ? result.recipient : result.sender;
                                    if (otherUser) {
                                        handleSelectRecipient(otherUser);
                                    }
                                }}
                                className="w-full text-left p-2 hover:bg-accent/30 rounded-lg transition-colors"
                            >
                                <p className="text-xs text-muted-foreground truncate">
                                    {result.sender?.username || "Unknown"}: {result.content}
                                </p>
                                <p className="text-[10px] text-muted-foreground/60">
                                    {new Date(result.created_at).toLocaleDateString()}
                                </p>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* User List */}
            <div className="flex-1 overflow-y-auto px-2">
                <div className="flex items-center justify-between px-2 py-2">
                    <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                        <Users size={12} />
                        Contacts ({sortedUsers.length})
                    </h3>
                    {totalUnread > 0 && (
                        <span className="text-[10px] text-purple-400 font-medium">
                            {totalUnread} unread
                        </span>
                    )}
                </div>

                {sortedUsers.length === 0 ? (
                    <div className="p-4 text-center text-muted-foreground">
                        {searchQuery ? (
                            <p className="text-sm">No users found</p>
                        ) : (
                            <div className="space-y-3">
                                <div className="w-16 h-16 bg-gradient-to-tr from-purple-500/20 to-pink-500/20 rounded-full mx-auto flex items-center justify-center">
                                    <span className="text-3xl">👋</span>
                                </div>
                                <p className="text-sm font-medium text-foreground">No contacts yet</p>
                                <p className="text-xs leading-relaxed">
                                    To chat with someone, they need to register on Whiite Chat first.
                                </p>
                                <div className="bg-muted/50 rounded-lg p-3 text-xs">
                                    <p className="font-semibold text-foreground mb-1">💡 Tip:</p>
                                    <p>Share the link <span className="text-purple-400">localhost:3001</span> with a friend so they can create an account!</p>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    sortedUsers.map(user => (
                        <ChatListItem
                            key={user.id}
                            user={user}
                            isActive={activeRecipient?.id === user.id}
                            isOnline={onlineUsers.has(user.id)}
                            unreadCount={unreadCounts[user.id] || 0}
                            onClick={() => handleSelectRecipient(user)}
                        />
                    ))
                )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-border/50 text-center text-[10px] text-muted-foreground">
                Whiite Chat v2.0 • {onlineUsers.size} online
            </div>
        </div>
    );
}
