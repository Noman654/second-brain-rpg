"use client";

import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Users } from "lucide-react";
import { useEffect, useState } from "react";
import { getHabitShares } from "@/lib/api/habitShares";

interface SharedHabitsBadgeProps {
    habitId: string;
}

export function SharedHabitsBadge({ habitId }: SharedHabitsBadgeProps) {
    const [shares, setShares] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadShares() {
            try {
                const data = await getHabitShares(habitId);
                setShares(data);
            } catch (error) {
                console.error('Error loading shares:', error);
            }
            setLoading(false);
        }
        loadShares();
    }, [habitId]);

    if (loading || shares.length === 0) {
        return null;
    }

    const pendingCount = shares.filter(s => s.status === 'pending').length;

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Badge variant="secondary" className="text-[10px] cursor-help">
                        <Users className="w-2.5 h-2.5 mr-1" />
                        {shares.length} {shares.length === 1 ? 'friend' : 'friends'}
                    </Badge>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                    <div className="space-y-2">
                        <p className="font-medium text-xs">Shared with:</p>
                        {shares.map((share, idx) => (
                            <div key={idx} className="text-xs border-b border-border/50 pb-1 last:border-0">
                                <div className="flex items-center gap-1">
                                    <span className={share.status === 'pending' ? 'text-yellow-500' : 'text-green-500'}>
                                        {share.status === 'pending' ? '⏳' : '✓'}
                                    </span>
                                    <span className="font-medium">{share.recipientUsername}</span>
                                </div>
                                {share.status === 'accepted' ? (
                                    <div className="text-muted-foreground ml-4">
                                        🔥 {share.recipientStreak} streak • ✓ {share.recipientCompletions} total
                                    </div>
                                ) : (
                                    <div className="text-muted-foreground ml-4 text-yellow-600">
                                        Waiting for acceptance...
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}
