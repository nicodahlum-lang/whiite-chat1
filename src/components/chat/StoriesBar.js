"use client";

import { useChat } from "@/context/ChatContext";

export default function StoriesBar() {
    const { users, currentUser } = useChat();

    // Filter out current user for stories (or keep them if we want "My Story")
    const storyUsers = [currentUser, ...users.filter(u => u.id !== currentUser.id)];

    return (
        <div className="flex gap-4 overflow-x-auto p-4 scrollbar-hide border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            {storyUsers.map((user, index) => (
                <div key={user.id} className="flex flex-col items-center min-w-[60px] cursor-pointer group">
                    <div className={`w-14 h-14 rounded-full p-[2px] ${index === 0 ? "bg-gradient-to-tr from-yellow-400 to-fuchsia-600" : "bg-gradient-to-tr from-yellow-400 via-red-500 to-fuchsia-600"} hover:scale-105 transition-transform duration-200`}>
                        <div className="w-full h-full rounded-full bg-background border-2 border-background flex items-center justify-center overflow-hidden">
                            <span className="text-2xl">{user.avatar}</span>
                        </div>
                    </div>
                    <span className="text-[10px] mt-1 text-muted-foreground truncate w-14 text-center">
                        {index === 0 ? "Your Story" : user.name.split(" ")[0]}
                    </span>
                    {index === 0 && (
                        <div className="absolute top-10 right-2 bg-primary text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] border border-background">
                            +
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}
