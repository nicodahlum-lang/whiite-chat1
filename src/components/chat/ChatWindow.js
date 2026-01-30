"use client";

import { useChat } from "@/context/ChatContext";
import { useState, useEffect, useRef } from "react";
import { Send, Phone, Video, Info, Image as ImageIcon, Mic, Heart, Smile, Camera } from "lucide-react";

export default function ChatWindow() {
    const { currentUser, activeRecipient, getMessages, sendMessage } = useChat();
    const [inputText, setInputText] = useState("");
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [activeRecipient, getMessages(activeRecipient?.id || "")]);

    if (!activeRecipient) {
        return (
            <div className="flex-1 flex items-center justify-center bg-background text-muted-foreground flex-col gap-4">
                <div className="w-24 h-24 bg-gradient-to-tr from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-4xl text-white shadow-xl animate-pulse">
                    ✨
                </div>
                <p className="text-lg font-medium">Send a message to start chatting</p>
            </div>
        );
    }

    const handleSend = (e) => {
        e.preventDefault();
        if (inputText.trim()) {
            sendMessage(activeRecipient.id, inputText);
            setInputText("");
        }
    };

    const messages = getMessages(activeRecipient.id);

    return (
        <div className="flex-1 flex flex-col bg-background h-full relative">
            {/* Header */}
            <div className="flex items-center justify-between p-3 px-4 border-b border-border/40 backdrop-blur-md bg-background/80 sticky top-0 z-10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-yellow-400 to-pink-600 p-[2px]">
                        <div className="w-full h-full rounded-full bg-background flex items-center justify-center text-lg overflow-hidden">
                            {activeRecipient.avatar}
                        </div>
                    </div>
                    <div className="flex flex-col">
                        <h3 className="font-semibold text-foreground text-[15px]">{activeRecipient.name}</h3>
                        <p className="text-xs text-muted-foreground">Active 1h ago</p>
                    </div>
                </div>
                <div className="flex items-center gap-5 text-purple-500">
                    <button className="hover:text-pink-600 transition-colors"><Phone size={24} strokeWidth={1.5} /></button>
                    <button className="hover:text-pink-600 transition-colors"><Video size={24} strokeWidth={1.5} /></button>
                    <button className="hover:text-pink-600 transition-colors"><Info size={24} strokeWidth={1.5} /></button>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-1">
                <div className="flex flex-col items-center py-8 space-y-2 opacity-50">
                    <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center text-4xl">
                        {activeRecipient.avatar}
                    </div>
                    <p className="text-sm font-medium">{activeRecipient.name}</p>
                    <p className="text-xs text-muted-foreground">Instagram • Facebook • Snapchat Mix</p>
                    <button className="text-xs bg-muted px-3 py-1 rounded-lg">View Profile</button>
                </div>

                {messages.map((msg, idx) => {
                    const isMe = msg.senderId === currentUser.id;
                    const showAvatar = !isMe && (idx === messages.length - 1 || messages[idx + 1]?.senderId === currentUser.id);

                    return (
                        <div key={msg.id} className={`flex w-full ${isMe ? "justify-end" : "justify-start"} group items-end gap-2`}>
                            {!isMe && (
                                <div className="w-7 h-7 rounded-full bg-muted flex-shrink-0 flex items-center justify-center text-xs overflow-hidden mb-1">
                                    {showAvatar ? activeRecipient.avatar : null}
                                </div>
                            )}

                            <div className="relative max-w-[70%]">
                                <div
                                    className={`px-4 py-2.5 rounded-2xl text-[15px] leading-snug transition-all ${isMe
                                        ? "bg-gradient-to-br from-purple-500 to-pink-600 text-white rounded-br-sm"
                                        : "bg-muted text-foreground rounded-bl-sm"
                                        }`}
                                >
                                    {msg.text}
                                </div>
                                {/* Reactions (Mock) */}
                                <div className={`absolute -bottom-2 ${isMe ? "-left-2" : "-right-2"} opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer`}>
                                    <div className="bg-background border border-border rounded-full p-1 shadow-sm hover:scale-110 transition-transform">
                                        <Heart size={12} className="text-red-500 fill-red-500" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 px-4 pb-6 bg-background">
                <div className="flex items-center gap-3 bg-muted/60 p-1.5 pr-2 rounded-full border border-border/50">
                    <button className="p-2 rounded-full bg-purple-500 text-white hover:bg-purple-600 transition-colors">
                        <Camera size={20} />
                    </button>
                    <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Message..."
                        className="flex-1 bg-transparent px-2 py-2 text-[15px] focus:outline-none placeholder:text-muted-foreground"
                    />
                    {inputText.trim() ? (
                        <button
                            onClick={handleSend}
                            className="text-purple-600 font-semibold text-sm px-2 animate-in fade-in zoom-in"
                        >
                            Send
                        </button>
                    ) : (
                        <div className="flex items-center gap-3 text-muted-foreground px-1">
                            <button className="hover:text-foreground transition-colors"><Mic size={22} /></button>
                            <button className="hover:text-foreground transition-colors"><ImageIcon size={22} /></button>
                            <button className="hover:text-foreground transition-colors"><Smile size={22} /></button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
