"use client";

import React, { useState, useRef } from "react";
import { X, Upload, Loader2, User, Save } from "lucide-react";
import { uploadImage, validateImage, createPreview, revokePreview } from "@/lib/imageUpload";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";

export default function ProfileModal({ isOpen, onClose }) {
    const { profile, supabase } = useAuth();
    const { updateProfile } = useChat();

    const [username, setUsername] = useState(profile?.username || "");
    const [status, setStatus] = useState(profile?.status || "");
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState(profile?.avatar_url);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);

    const fileInputRef = useRef(null);

    React.useEffect(() => {
        if (isOpen && profile) {
            setUsername(profile.username || "");
            setStatus(profile.status || "");
            setAvatarPreview(profile.avatar_url);
            setAvatarFile(null);
            setError(null);
            setSuccess(false);
        }
    }, [isOpen, profile]);

    if (!isOpen) return null;

    const handleFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            const validation = validateImage(file);
            if (!validation.valid) {
                setError(validation.error);
                return;
            }
            setAvatarFile(file);
            const url = createPreview(file);
            setAvatarPreview(url);
            setError(null);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        setError(null);
        setSuccess(false);

        let avatarUrl = profile.avatar_url;

        try {
            if (avatarFile) {
                // Upload new avatar
                const { url, error: uploadError } = await uploadImage(supabase, avatarFile, profile.id, 'chat-images'); // Using existing bucket
                if (uploadError) throw new Error(uploadError);
                avatarUrl = url;
            }

            const updates = {
                username: username.trim(),
                status: status.trim(),
                avatar_url: avatarUrl,
                updated_at: new Date().toISOString(),
            };

            const { success, error: updateError } = await updateProfile(updates);

            if (!success) throw new Error(updateError);

            setSuccess(true);
            setTimeout(() => {
                onClose();
            }, 1500);

        } catch (err) {
            setError(err.message);
        } finally {
            setIsSaving(false);
            if (avatarFile) {
                revokePreview(avatarPreview);
            }
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-background border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-border bg-muted/20">
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                        <User size={20} className="text-purple-500" />
                        Edit Profile
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSave} className="p-6 space-y-6">

                    {/* Avatar Upload */}
                    <div className="flex flex-col items-center gap-3">
                        <div className="relative group">
                            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-border shadow-inner bg-muted">
                                {avatarPreview ? (
                                    <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-4xl">👤</div>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer text-white"
                            >
                                <Upload size={24} />
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-sm text-purple-400 hover:text-purple-300 font-medium"
                        >
                            Change Photo
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileSelect}
                        />
                    </div>

                    {/* Fields */}
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Username</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full p-2.5 rounded-lg bg-muted/50 border border-border focus:border-purple-500 focus:ring-1 focus:ring-purple-500 focus:outline-none transition-all"
                                placeholder="Your username"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Status</label>
                            <input
                                type="text"
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className="w-full p-2.5 rounded-lg bg-muted/50 border border-border focus:border-purple-500 focus:ring-1 focus:ring-purple-500 focus:outline-none transition-all"
                                placeholder="What's on your mind?"
                            />
                        </div>
                    </div>

                    {/* Feedback */}
                    {error && (
                        <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="p-3 rounded-lg bg-green-500/10 text-green-500 text-sm font-medium flex items-center gap-2">
                            <Loader2 size={16} className="animate-spin" /> {/* Just reusing loader for now */}
                            Profile updated successfully!
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 p-2.5 rounded-xl border border-border hover:bg-muted font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="flex-1 p-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-pink-600 text-white font-medium hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20 transition-all"
                        >
                            {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
