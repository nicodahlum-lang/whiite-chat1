"use client";

import { useChat } from "@/context/ChatContext";
import React, { useState, useEffect, useRef, useCallback, useMemo, Suspense } from "react";
import { Send, Phone, Video, Image as ImageIcon, Mic, Smile, MoreVertical, Check, CheckCheck, Loader2, X, Search, Heart, Trash2, Edit2 } from "lucide-react";
import { validateImage, createPreview, revokePreview } from "@/lib/imageUpload";

// Lazy load EmojiPicker (heavy dependency)
const EmojiPicker = React.lazy(() => import('emoji-picker-react'));

// Memoized Message Item with Actions
const MessageItem = React.memo(({ msg, isMe, sender, onReactionClick, onDelete, onEdit }) => {
    const isOptimistic = msg.optimistic;
    const isRead = msg.read_at;
    const hasImage = msg.image_url;
    const [isEditing, setIsEditing] = useState(false);
    const [editContent, setEditContent] = useState(msg.content);

    const handleSaveEdit = () => {
        if (editContent.trim() !== msg.content) {
            onEdit(msg.id, editContent);
        }
        setIsEditing(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSaveEdit();
        } else if (e.key === "Escape") {
            setIsEditing(false);
            setEditContent(msg.content);
        }
    };

    return (
        <div className={`flex w-full ${isMe ? "justify-end" : "justify-start"} group items-end gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200`}>
            {!isMe && (
                <div className="w-7 h-7 rounded-full bg-muted flex-shrink-0 flex items-center justify-center text-xs overflow-hidden mb-1">
                    {sender?.avatar_url ? (
                        <img src={sender.avatar_url} alt="" className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                        <span>👤</span>
                    )}
                </div>
            )}

            <div className="relative max-w-[70%]">
                <div
                    className={`rounded-2xl text-[15px] leading-snug shadow-sm overflow-hidden ${isMe
                        ? `bg-gradient-to-br from-purple-500 to-pink-600 text-white rounded-br-sm ${isOptimistic ? "opacity-70" : ""}`
                        : "bg-muted text-foreground rounded-bl-sm"
                        }`}
                >
                    {/* Actions Menu (Only for own messages) */}
                    {isMe && !isEditing && (
                        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-background/20 backdrop-blur-md rounded-lg flex items-center overflow-hidden z-10 shadow-sm border border-white/20">
                            <button
                                onClick={() => setIsEditing(true)}
                                className="p-1 px-1.5 hover:bg-white/20 text-white/90"
                                title="Edit"
                            >
                                <Edit2 size={10} />
                            </button>
                            <button
                                onClick={() => {
                                    if (window.confirm("Delete this message?")) {
                                        onDelete(msg.id);
                                    }
                                }}
                                className="p-1 px-1.5 hover:bg-white/20 text-white/90"
                                title="Delete"
                            >
                                <Trash2 size={10} />
                            </button>
                        </div>
                    )}

                    {isEditing ? (
                        <div className="min-w-[200px] p-2">
                            <input
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="w-full bg-black/20 text-white rounded px-2 py-1 outline-none border border-white/20 focus:border-white/50 text-sm"
                                autoFocus
                            />
                            <div className="text-[10px] mt-1 opacity-70 text-white">
                                Enter to save • Esc to cancel
                            </div>
                        </div>
                    ) : (
                        <>
                            {hasImage && (
                                <div className="relative">
                                    <img
                                        src={msg.image_url}
                                        alt="Shared image"
                                        className="max-w-full max-h-64 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                        onClick={() => window.open(msg.image_url, "_blank")}
                                        loading="lazy"
                                    />
                                </div>
                            )}
                            {msg.content && (
                                <div className={`px-4 py-2.5 ${hasImage ? "pt-2" : ""}`}>
                                    {msg.content}
                                </div>
                            )}

                            <div className={`px-4 py-1 flex items-center justify-end gap-1 text-[10px] ${isMe ? "text-white/70" : "text-muted-foreground"}`}>
                                {msg.created_at !== msg.updated_at && msg.updated_at && !hasImage && (
                                    <span className="italic mr-1">(edited)</span>
                                )}
                                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                {isMe && (
                                    <span className={isRead ? "text-blue-200" : ""}>
                                        {isRead ? <CheckCheck size={12} /> : <Check size={12} />}
                                    </span>
                                )}
                            </div>

                            {msg.reactions && msg.reactions.length > 0 && (
                                <div className="flex gap-1 flex-wrap px-2 pb-1.5 -mt-1">
                                    {msg.reactions.map((r, i) => (
                                        <span key={i} className="bg-background/20 backdrop-blur-sm rounded-full px-1.5 py-0.5 text-[10px] shadow-sm select-none">
                                            {r.emoji}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
                <div className={`text-[10px] mt-1 ${isMe ? "text-right" : "text-left"} text-muted-foreground flex items-center gap-1 ${isMe ? "justify-end" : "justify-start"}`}>
                    <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    {isMe && (
                        isOptimistic ? (
                            <Loader2 size={10} className="animate-spin" />
                        ) : isRead ? (
                            <CheckCheck size={12} className="text-blue-400" />
                        ) : (
                            <Check size={12} className="text-muted-foreground" />
                        )
                    )}
                </div>

                {/* Reaction Button (visible on hover) */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onReactionClick(msg.id);
                    }}
                    className={`absolute ${isMe ? "-left-8" : "-right-8"} top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-muted/50 rounded-full text-muted-foreground`}
                    title="Add reaction"
                >
                    <Smile size={16} />
                </button>
            </div>
        </div>
    );
});

MessageItem.displayName = "MessageItem";

// Typing indicator component
const TypingIndicator = React.memo(({ username }) => (
    <div className="flex items-center gap-2 text-muted-foreground text-sm pl-9 py-2">
        <div className="flex gap-1">
            <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
        <span className="text-purple-400">{username} is typing...</span>
    </div>
));

TypingIndicator.displayName = "TypingIndicator";

// Image preview component
const ImagePreview = React.memo(({ file, onRemove }) => {
    const [preview, setPreview] = useState(null);

    useEffect(() => {
        if (file) {
            const url = createPreview(file);
            setPreview(url);
            return () => revokePreview(url);
        }
    }, [file]);

    if (!preview) return null;

    return (
        <div className="relative inline-block">
            <img src={preview} alt="Preview" className="max-h-20 rounded-lg border border-border" />
            <button
                onClick={onRemove}
                className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-1 shadow-lg hover:bg-destructive/80 transition-colors"
            >
                <X size={12} />
            </button>
        </div>
    );
});

ImagePreview.displayName = "ImagePreview";

export default function ChatWindow() {
    const {
        currentUser,
        activeRecipient,
        messages,
        sendMessage,
        sendImageMessage,
        onlineUsers,
        isLoading,
        isUploading,
        typingUsers,
        setTyping,
        addReaction,
        editMessage,
        deleteMessage
    } = useChat();

    const [inputText, setInputText] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);
    const [imageError, setImageError] = useState(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [reactingToMessageId, setReactingToMessageId] = useState(null);

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);
    const fileInputRef = useRef(null);
    const typingTimeoutRef = useRef(null);

    // Toggle Emoji Picker
    const toggleEmojiPicker = useCallback(() => {
        setShowEmojiPicker(prev => !prev);
    }, []);

    // Handle Emoji Click (Input)
    const onEmojiClick = useCallback((emojiObject) => {
        if (reactingToMessageId) {
            addReaction(reactingToMessageId, emojiObject.emoji);
            setReactingToMessageId(null);
            setShowEmojiPicker(false);
        } else {
            setInputText(prev => prev + emojiObject.emoji);
            inputRef.current?.focus();
        }
    }, [reactingToMessageId, addReaction]);

    // Close Emoji Picker on outside click (simplified)
    // In a real app we'd use a click outside hook

    // Auto-scroll to bottom
    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages, scrollToBottom]);

    // Focus input when recipient changes
    useEffect(() => {
        if (activeRecipient) {
            inputRef.current?.focus();
        }
    }, [activeRecipient]);

    // Handle typing indicator
    const handleInputChange = useCallback((e) => {
        setInputText(e.target.value);

        if (activeRecipient) {
            // Set typing to true
            setTyping(activeRecipient.id, true);

            // Clear previous timeout
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            // Set typing to false after 2 seconds of no typing
            typingTimeoutRef.current = setTimeout(() => {
                setTyping(activeRecipient.id, false);
            }, 2000);
        }
    }, [activeRecipient, setTyping]);

    // Cleanup typing timeout
    useEffect(() => {
        return () => {
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
        };
    }, []);

    // Handle image selection
    const handleImageSelect = useCallback((e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const validation = validateImage(file);
        if (!validation.valid) {
            setImageError(validation.error);
            return;
        }

        setImageError(null);
        setSelectedImage(file);
    }, []);

    // Remove selected image
    const handleRemoveImage = useCallback(() => {
        setSelectedImage(null);
        setImageError(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }, []);

    const handleSend = useCallback(async (e) => {
        e?.preventDefault();
        if ((!inputText.trim() && !selectedImage) || !activeRecipient || isSending) return;

        const text = inputText;
        const image = selectedImage;

        setInputText("");
        setSelectedImage(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
        setIsSending(true);

        // Stop typing indicator
        setTyping(activeRecipient.id, false);

        let result;
        if (image) {
            result = await sendImageMessage(activeRecipient.id, image, text);
        } else {
            result = await sendMessage(activeRecipient.id, text);
        }

        setIsSending(false);

        if (!result.success) {
            setInputText(text);
            if (image) setSelectedImage(image);
        } else {
            inputRef.current?.focus();
        }
    }, [inputText, selectedImage, activeRecipient, sendMessage, sendImageMessage, isSending, setTyping]);

    // Handle keyboard shortcuts
    const handleKeyDown = useCallback((e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    }, [handleSend]);

    // Memoized online status
    const isOnline = useMemo(() =>
        activeRecipient ? onlineUsers.has(activeRecipient.id) : false
        , [activeRecipient, onlineUsers]);

    // Check if recipient is typing
    const recipientIsTyping = useMemo(() =>
        activeRecipient && typingUsers[activeRecipient.id]
        , [activeRecipient, typingUsers]);

    if (!activeRecipient) {
        return (
            <div className="flex-1 flex items-center justify-center bg-background text-muted-foreground flex-col gap-4">
                <div className="w-28 h-28 bg-gradient-to-tr from-purple-500/20 to-pink-500/20 rounded-full flex items-center justify-center shadow-2xl">
                    <span className="text-5xl">✨</span>
                </div>
                <p className="text-xl font-semibold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    Select a chat
                </p>
                <p className="text-sm text-muted-foreground">Choose a contact from the sidebar to start messaging</p>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col bg-background h-full relative">
            {/* Header */}
            <div className="flex items-center justify-between p-3 px-4 border-b border-border/40 backdrop-blur-md bg-background/80 sticky top-0 z-10">
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-400 to-pink-500 p-[2px] shadow-lg">
                            <div className="w-full h-full rounded-full bg-background flex items-center justify-center text-lg overflow-hidden">
                                {activeRecipient.avatar_url ? (
                                    <img src={activeRecipient.avatar_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                    <span>👤</span>
                                )}
                            </div>
                        </div>
                        {isOnline && (
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background rounded-full" />
                        )}
                    </div>
                    <div className="flex flex-col">
                        <h3 className="font-semibold text-foreground text-[15px]">
                            {activeRecipient.username || "User"}
                        </h3>
                        <p className={`text-xs transition-colors ${isOnline ? "text-green-400" : "text-muted-foreground"}`}>
                            {recipientIsTyping ? (
                                <span className="text-purple-400 animate-pulse">typing...</span>
                            ) : isOnline ? "Online" : "Offline"}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button className="p-2 hover:bg-accent rounded-full transition-colors text-muted-foreground hover:text-purple-400">
                        <Phone size={20} strokeWidth={1.5} />
                    </button>
                    <button className="p-2 hover:bg-accent rounded-full transition-colors text-muted-foreground hover:text-purple-400">
                        <Video size={20} strokeWidth={1.5} />
                    </button>
                    <button className="p-2 hover:bg-accent rounded-full transition-colors text-muted-foreground hover:text-purple-400">
                        <MoreVertical size={20} strokeWidth={1.5} />
                    </button>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {isLoading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 size={32} className="animate-spin text-purple-500" />
                    </div>
                ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full gap-3 opacity-60">
                        <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center text-4xl">
                            👋
                        </div>
                        <p className="text-sm font-medium">No messages yet</p>
                        <p className="text-xs text-muted-foreground">Say hello to {activeRecipient.username}!</p>
                    </div>
                ) : (
                    messages.map((msg) => {
                        const isMe = msg.sender_id === currentUser?.id;
                        return (
                            <MessageItem
                                key={msg.id}
                                msg={msg}
                                isMe={isMe}
                                sender={isMe ? currentUser : activeRecipient}
                                onReactionClick={(msgId) => {
                                    setReactingToMessageId(msgId);
                                    setShowEmojiPicker(true);
                                }}
                                onDelete={deleteMessage}
                                onEdit={editMessage}
                            />
                        );
                    })
                )}

                {/* Typing indicator */}
                {recipientIsTyping && (
                    <TypingIndicator username={activeRecipient.username} />
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Emoji Picker Popover */}
            {showEmojiPicker && (
                <div className="absolute bottom-20 left-4 z-50 shadow-xl rounded-xl overflow-hidden border border-border">
                    <Suspense fallback={<div className="p-4 flex items-center justify-center h-[300px] w-[300px] bg-background"><Loader2 className="animate-spin" /></div>}>
                        <EmojiPicker
                            onEmojiClick={onEmojiClick}
                            theme="dark"
                            lazyLoadEmojis={true}
                        />
                    </Suspense>
                </div>
            )}

            {/* Image preview */}
            {(selectedImage || imageError) && (
                <div className="px-4 py-2 bg-muted/30 border-t border-border/40">
                    {selectedImage && (
                        <ImagePreview file={selectedImage} onRemove={handleRemoveImage} />
                    )}
                    {imageError && (
                        <div className="text-destructive text-sm flex items-center gap-2">
                            <X size={14} />
                            {imageError}
                        </div>
                    )}
                </div>
            )}

            {/* Input */}
            <div className="p-3 px-4 pb-6 bg-background/80 backdrop-blur-sm border-t border-border/40">
                <form onSubmit={handleSend} className="flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-3 bg-muted/60 p-2 px-4 rounded-full border border-border/50 focus-within:border-purple-500/50 focus-within:ring-2 focus-within:ring-purple-500/20 transition-all">
                        <button
                            type="button"
                            onClick={toggleEmojiPicker}
                            className={`transition-colors ${showEmojiPicker ? "text-purple-400" : "text-muted-foreground hover:text-foreground"}`}
                        >
                            <Smile size={20} />
                        </button>
                        <input
                            ref={inputRef}
                            type="text"
                            value={inputText}
                            onChange={handleInputChange}
                            onKeyDown={handleKeyDown}
                            placeholder={selectedImage ? "Add a caption..." : reactingToMessageId ? "Pick an emoji to react..." : "Type a message..."}
                            className="flex-1 bg-transparent text-[15px] focus:outline-none placeholder:text-muted-foreground/70"
                            disabled={isSending || isUploading}
                            autoFocus
                        />
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/gif,image/webp"
                            onChange={handleImageSelect}
                            className="hidden"
                        />
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-muted-foreground hover:text-purple-400 transition-colors"
                            disabled={isUploading}
                        >
                            <ImageIcon size={20} />
                        </button>
                    </div>

                    <button
                        type="submit"
                        disabled={(!inputText.trim() && !selectedImage) || isSending || isUploading}
                        className={`p-3 rounded-full transition-all duration-200 ${(inputText.trim() || selectedImage) && !isSending && !isUploading
                            ? "bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-lg hover:shadow-purple-500/25 hover:scale-105"
                            : "bg-muted text-muted-foreground"
                            }`}
                    >
                        {isSending || isUploading ? (
                            <Loader2 size={20} className="animate-spin" />
                        ) : (inputText.trim() || selectedImage) ? (
                            <Send size={20} />
                        ) : (
                            <Mic size={20} />
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
