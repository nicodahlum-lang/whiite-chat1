"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import ChatSidebar from "@/components/chat/ChatSidebar";
import ChatWindow from "@/components/chat/ChatWindow";
import { Loader2 } from "lucide-react";

export default function Home() {
    const { user, loading, profile } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.push("/login");
        }
    }, [user, loading, router]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <Loader2 size={40} className="animate-spin text-purple-500" />
            </div>
        );
    }

    if (!user) {
        return null; // Will redirect
    }

    return (
        <main className="flex h-screen w-full bg-background overflow-hidden">
            <ChatSidebar />
            <div className="flex-1 flex flex-col h-full border-l border-border">
                <ChatWindow />
            </div>
        </main>
    );
}
