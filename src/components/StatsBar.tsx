"use client";

import { useGameStore } from "@/lib/store";
import { Progress } from "@/components/ui/progress";
import { Swords, Brain, Users, Coins, Menu } from "lucide-react";
import { MobileNav } from "./MobileNav";

export function StatsBar() {
    const { profile } = useGameStore();

    // Default values while loading
    const level = profile?.level ?? 1;
    const currentXP = profile?.current_xp ?? 0;
    const xpToNextLevel = profile?.xp_to_next_level ?? 100;
    const strength = profile?.strength ?? 1;
    const intellect = profile?.intellect ?? 1;
    const charisma = profile?.charisma ?? 1;
    const wealth = profile?.wealth ?? 1;

    const xpPercentage = Math.min(100, (currentXP / xpToNextLevel) * 100);

    return (
        <div className="border-b bg-background p-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between sticky top-0 z-10 shadow-sm">
            <div className="flex items-center justify-between md:justify-start gap-4 w-full md:w-auto">
                <div className="flex items-center gap-3">
                    <MobileNav />
                    <div className="flex items-center justify-center w-10 h-10 md:w-12 md:h-12 bg-primary text-primary-foreground rounded-full font-bold text-lg md:text-xl ring-2 ring-primary/20">
                        {level}
                    </div>
                </div>
                <div className="flex flex-col gap-1 flex-1 md:min-w-[200px]">
                    <div className="flex justify-between text-[10px] md:text-xs font-medium text-muted-foreground">
                        <span>XP Progress</span>
                        <span>
                            {currentXP} / {xpToNextLevel}
                        </span>
                    </div>
                    <Progress value={xpPercentage} className="h-2 md:h-2.5" />
                </div>
            </div>

            <div className="flex items-center gap-4 md:gap-6 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
                <AttributeDisplay
                    icon={<Swords className="w-4 h-4 text-red-500" />}
                    label="STR"
                    value={strength}
                />
                <AttributeDisplay
                    icon={<Brain className="w-4 h-4 text-blue-500" />}
                    label="INT"
                    value={intellect}
                />
                <AttributeDisplay
                    icon={<Users className="w-4 h-4 text-purple-500" />}
                    label="CHA"
                    value={charisma}
                />
                <AttributeDisplay
                    icon={<Coins className="w-4 h-4 text-yellow-500" />}
                    label="WLTH"
                    value={wealth}
                />
            </div>
        </div>
    );
}

function AttributeDisplay({ icon, label, value }: { icon: React.ReactNode, label: string, value: number }) {
    return (
        <div className="flex items-center gap-2 bg-secondary/50 px-3 py-1.5 rounded-md border">
            {icon}
            <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-muted-foreground leading-none">{label}</span>
                <span className="font-bold leading-none">{value}</span>
            </div>
        </div>
    )
}
