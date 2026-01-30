import "./globals.css";
import { ChatProvider } from "@/context/ChatContext";

export const metadata = {
    title: "Whiite Chat",
    description: "Peer to Peer Chat Application",
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body className="antialiased">
                <ChatProvider>
                    {children}
                </ChatProvider>
            </body>
        </html>
    );
}
