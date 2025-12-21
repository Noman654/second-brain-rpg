"use client";

import { Sidebar } from "@/components/Sidebar";
import { StatsBar } from "@/components/StatsBar";
import { GameDataProvider } from "@/components/GameDataProvider";
import { WelcomeModal } from "@/components/WelcomeModal";
import { useState, useEffect } from "react";

export default function ProtectedLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [showWelcome, setShowWelcome] = useState(false);

    useEffect(() => {
        // Check if user has seen the welcome modal before
        const hasSeenWelcome = localStorage.getItem('hasSeenWelcome');
        if (!hasSeenWelcome) {
            setShowWelcome(true);
        }
    }, []);

    const handleCloseWelcome = () => {
        localStorage.setItem('hasSeenWelcome', 'true');
        setShowWelcome(false);
    };

    return (
        <>
            <WelcomeModal open={showWelcome} onClose={handleCloseWelcome} />
            <Sidebar />
            <main className="flex-1 flex flex-col h-full overflow-hidden">
                <StatsBar />
                <div className="flex-1 overflow-auto p-4 md:p-8">
                    <GameDataProvider>
                        {children}
                    </GameDataProvider>
                </div>
            </main>
        </>
    );
}
