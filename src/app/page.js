"use client";

import ChatSidebar from "@/components/chat/ChatSidebar";
import ChatWindow from "@/components/chat/ChatWindow";

export default function Home() {
    return (
        <main className="flex h-screen w-full bg-background overflow-hidden">
            <ChatSidebar />
            <div className="flex-1 flex flex-col h-full border-l border-border">
                <ChatWindow />
            </div>
        </main>
    );
}
