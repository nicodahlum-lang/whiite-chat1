"use client";

import { useChat } from "@/context/ChatContext";
import StoriesBar from "./StoriesBar";
import { Search, MoreHorizontal, Edit, Camera } from "lucide-react";

export default function ChatSidebar() {
    const { users, currentUser, activeRecipient, setActiveRecipient } = useChat();

    const otherUsers = users.filter(u => u.id !== currentUser.id);

    return (
        <div className="w-96 border-r border-border bg-background flex flex-col h-full z-20">
            {/* Header (Instagram/WhatsApp Mixed Style) */}
            <div className="p-4 flex items-center justify-between sticky top-0 bg-background/95 backdrop-blur z-10">
                <div className="flex items-center gap-3">
                    <h1 className="text-xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
                        Chats
                    </h1>
                </div>
                <div className="flex items-center gap-4 text-primary">
                    <button className="hover:bg-accent p-2 rounded-full transition-colors"><Camera size={22} /></button>
                    <button className="hover:bg-accent p-2 rounded-full transition-colors"><Edit size={22} /></button>
                </div>
            </div>

            {/* Search Bar (iOS Style) */}
            <div className="px-4 pb-2">
                <div className="bg-muted/50 rounded-xl flex items-center px-3 py-2 gap-2">
                    <Search size={16} className="text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Search"
                        className="bg-transparent text-sm w-full focus:outline-none placeholder:text-muted-foreground/70"
                    />
                </div>
            </div>

            {/* Stories */}
            <StoriesBar />

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto px-2 pt-2">
                {otherUsers.map(user => (
                    <button
                        key={user.id}
                        onClick={() => setActiveRecipient(user)}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all mb-1 ${activeRecipient?.id === user.id
                            ? "bg-accent/50"
                            : "hover:bg-accent/30"
                            }`}
                    >
                        <div className="relative">
                            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center text-2xl border border-border/50">
                                {user.avatar}
                            </div>
                            {/* Online Indicator */}
                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full"></div>
                        </div>

                        <div className="flex-1 min-w-0 text-left">
                            <div className="flex items-center justify-between mb-0.5">
                                <span className={`font-semibold text-[15px] truncate ${activeRecipient?.id === user.id ? "text-foreground" : "text-foreground"}`}>
                                    {user.name}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                    {["2m", "1h", "Yesterday"][user.id.length % 3]}
                                </span>
                            </div>
                            <div className="flex items-center gap-1">
                                <p className="text-sm text-muted-foreground truncate w-full pr-4">
                                    {activeRecipient?.id === user.id ? "Typing..." : "Tap to chat • Snap delivered"}
                                </p>
                            </div>
                        </div>

                        {/* Unread Badge (Mock) */}
                        {user.id.length % 2 === 0 && (
                            <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-[10px] text-white font-bold">
                                1
                            </div>
                        )}
                    </button>
                ))}
            </div>

            {/* Bottom Nav (Mock for consistency within sidebar if viewed on mobile) */}
            <div className="border-t border-border p-3 flex justify-around text-muted-foreground md:hidden">
                <div className="flex flex-col items-center gap-1 text-blue-500">
                    <div className="w-6 h-6 bg-current rounded-full opacity-20"></div>
                    <span className="text-[10px]">Chats</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                    <div className="w-6 h-6 bg-current rounded-full opacity-20"></div>
                    <span className="text-[10px]">Calls</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                    <div className="w-6 h-6 bg-current rounded-full opacity-20"></div>
                    <span className="text-[10px]">People</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                    <div className="w-6 h-6 bg-current rounded-full opacity-20"></div>
                    <span className="text-[10px]">Stories</span>
                </div>
            </div>
        </div>
    );
}
