"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ChevronDown, ChevronUp, Users, Trophy, Flame } from "lucide-react";
import { useEffect, useState } from "react";
import { getHabitShares } from "@/lib/api/habitShares";
import { cn } from "@/lib/utils";

interface AlliesTrackerProps {
    habitId: string;
    userStreak: number;
    userCompletions: number;
}

interface AllyData {
    id: string;
    username: string;
    streak: number;
    completions: number;
    status: 'pending' | 'accepted' | 'declined';
    isUser?: boolean;
    isSenderView?: boolean; // Track if we are the sender of this share
}

export function AlliesTracker({ habitId, userStreak, userCompletions }: AlliesTrackerProps) {
    const [allies, setAllies] = useState<AllyData[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        async function loadAllies() {
            try {
                const shares = await getHabitShares(habitId);
                const allyData: AllyData[] = shares.map(share => ({
                    id: share.id,
                    username: share.recipientUsername,
                    streak: share.recipientStreak || 0,
                    completions: share.recipientCompletions || 0,
                    status: share.status,
                    isSenderView: share.isSenderView
                }));
                setAllies(allyData);
            } catch (error) {
                console.error('Error loading allies:', error);
            }
            setLoading(false);
        }
        loadAllies();
    }, [habitId, userStreak, userCompletions]);

    if (loading || allies.length === 0) {
        return null;
    }

    // Add user to the list and sort by streak (descending)
    const allParticipants: AllyData[] = [
        { id: 'user', username: 'You', streak: userStreak, completions: userCompletions, status: 'accepted' as const, isUser: true },
        ...allies.filter(a => a.status === 'accepted')
    ].sort((a, b) => b.streak - a.streak || b.completions - a.completions);

    // Only show pending allies where we are the sender (waiting for them to accept)
    const pendingAllies = allies.filter(a => a.status === 'pending' && a.isSenderView);
    const userRank = allParticipants.findIndex(p => p.isUser) + 1;
    const maxStreak = Math.max(...allParticipants.map(p => p.streak), 1);

    const getRankEmoji = (rank: number) => {
        if (rank === 1) return '🥇';
        if (rank === 2) return '🥈';
        if (rank === 3) return '🥉';
        return `#${rank}`;
    };

    const getMotivationalMessage = (ally: AllyData, rank: number) => {
        if (ally.isUser) {
            if (rank === 1) return "You're leading! 🔥";
            const leader = allParticipants[0];
            const diff = leader.streak - ally.streak;
            return diff > 0 ? `${diff} days behind` : "Keep going!";
        }
        return null;
    };

    return (
        <div className="mt-3 border-t pt-3">
            <div
                className="flex items-center justify-between w-full h-8 px-2 text-xs rounded-md transition-colors hover:bg-muted/50 cursor-pointer group select-none"
                onClick={() => setExpanded(!expanded)}
            >
                <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span className="font-medium">Allies ({allies.length})</span>
                    {userRank === 1 && allParticipants.length > 1 && (
                        <Badge variant="secondary" className="text-[9px] px-1.5 py-0 bg-yellow-100 text-yellow-700">
                            Leading!
                        </Badge>
                    )}
                </span>
                <div className="flex items-center gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 hover:bg-muted"
                        onClick={(e) => {
                            e.stopPropagation();
                            setLoading(true);
                            // Trigger re-fetch
                            const loadAllies = async () => {
                                try {
                                    const shares = await getHabitShares(habitId);
                                    const allyData: AllyData[] = shares.map(share => ({
                                        id: share.id,
                                        username: share.recipientUsername,
                                        streak: share.recipientStreak || 0,
                                        completions: share.recipientCompletions || 0,
                                        status: share.status,
                                        isSenderView: share.isSenderView
                                    }));
                                    setAllies(allyData);
                                } catch (error) {
                                    console.error('Error loading allies:', error);
                                }
                                setLoading(false);
                            };
                            loadAllies();
                        }}
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={cn("w-3 h-3", loading && "animate-spin")}
                        >
                            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                            <path d="M3 3v5h5" />
                            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                            <path d="M16 16h5v5" />
                        </svg>
                    </Button>
                    {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </div>
            </div>

            {expanded && (
                <div className="mt-2 space-y-2">
                    {/* Accepted allies with comparison */}
                    {allParticipants.map((participant, idx) => {
                        const rank = idx + 1;
                        const progressPercent = maxStreak > 0 ? (participant.streak / maxStreak) * 100 : 0;

                        return (
                            <div
                                key={participant.id}
                                className={cn(
                                    "rounded-lg p-2 text-xs",
                                    participant.isUser
                                        ? "bg-primary/5 border border-primary/20"
                                        : "bg-secondary/30"
                                )}
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm">{getRankEmoji(rank)}</span>
                                        <span className={cn("font-medium", participant.isUser && "text-primary")}>
                                            {participant.username}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3 text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                            <Flame className="w-3 h-3 text-orange-500" />
                                            {participant.streak}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Trophy className="w-3 h-3 text-amber-500" />
                                            {participant.completions}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Progress
                                        value={progressPercent}
                                        className={cn(
                                            "h-1.5 flex-1",
                                            participant.isUser && "[&>div]:bg-primary"
                                        )}
                                    />
                                    {participant.isUser && (
                                        <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                                            {getMotivationalMessage(participant, rank)}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {/* Pending allies */}
                    {pendingAllies.map(ally => (
                        <div
                            key={ally.id}
                            className="rounded-lg p-2 text-xs bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800/30"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm">⏳</span>
                                    <span className="font-medium text-yellow-700 dark:text-yellow-400">
                                        {ally.username}
                                    </span>
                                </div>
                                <span className="text-yellow-600 dark:text-yellow-500 text-[10px]">
                                    Waiting for acceptance...
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
