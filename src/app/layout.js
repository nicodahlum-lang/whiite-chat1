import "./globals.css";
import { ChatProvider } from "@/context/ChatContext";
import { AuthProvider } from "@/context/AuthContext";

export const metadata = {
    title: "Whiite Chat",
    description: "Peer to Peer Chat Application",
    manifest: "/manifest.json",
};

export const viewport = {
    themeColor: "#a855f7",
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body className="antialiased">
                <AuthProvider>
                    <ChatProvider>
                        {children}
                    </ChatProvider>
                </AuthProvider>
            </body>
        </html>
    );
}
