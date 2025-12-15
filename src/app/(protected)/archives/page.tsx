"use client";

import { useGameStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Archive, Trophy, Calendar } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";

export default function ArchivesPage() {
    const { archives } = useGameStore();
    const [limit, setLimit] = useState(6);
    const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

    return (
        <div className="max-w-6xl mx-auto space-y-8">
            <div className="space-y-1">
                <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                    <Archive className="w-6 h-6 text-primary" />
                    Graveyard (Archives)
                </h2>
                <p className="text-muted-foreground">
                    Completed quests and achievements. Your Hall of Fame!
                </p>
            </div>

            {archives.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-lg bg-muted/10 text-center">
                    <Trophy className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
                    <h3 className="text-lg font-medium">No Achievements Yet</h3>
                    <p className="text-muted-foreground mb-4 max-w-md">
                        Complete quests to add them to your Hall of Fame.
                    </p>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {archives.slice(0, limit).map((item) => (
                            <Card key={item.id} className="hover:shadow-md transition-all bg-gradient-to-br from-amber-500/5 to-yellow-500/5 border-amber-500/20">
                                <CardHeader className="pb-2">
                                    <div className="flex items-center justify-between w-full">
                                        <div className="flex items-center gap-2 flex-1">
                                            <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                                            <CardTitle className="text-base font-bold line-clamp-1">{item.title}</CardTitle>
                                        </div>
                                        {item.details?.realmTitle && (
                                            <Badge variant="secondary" className="text-[10px] h-5 bg-secondary/50 ml-2 whitespace-nowrap">
                                                {item.details.realmTitle}
                                            </Badge>
                                        )}
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {item.details?.milestones && item.details.milestones.length > 0 && (
                                        <div className="mb-4 space-y-1 bg-muted/20 p-2 rounded text-xs">
                                            <p className="font-semibold text-muted-foreground mb-1.5">Milestones:</p>
                                            {(expandedItems[item.id] ? item.details.milestones : item.details.milestones.slice(0, 3)).map((m: any, i: number) => (
                                                <div key={i} className="flex items-start gap-2">
                                                    <div className="mt-0.5">
                                                        <Trophy className="w-2.5 h-2.5 text-green-500 opacity-70" />
                                                    </div>
                                                    <span className="line-through opacity-70">{m.text}</span>
                                                </div>
                                            ))}
                                            {item.details.milestones.length > 3 && (
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    className="w-full h-6 text-[10px] font-medium mt-2 bg-secondary/80 hover:bg-secondary"
                                                    onClick={() => setExpandedItems(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                                                >
                                                    {expandedItems[item.id] ? "Show Less" : `View ${item.details.milestones.length - 3} More Milestones`}
                                                </Button>
                                            )}
                                        </div>
                                    )}
                                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                                        <Badge variant="outline" className="text-[10px]">
                                            {item.type}
                                        </Badge>
                                        <div className="flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            {format(new Date(item.completed_date), 'MMM d, yyyy')}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    {archives.length > limit && (
                        <div className="flex justify-center pt-4">
                            <Button variant="outline" onClick={() => setLimit(l => l + 6)} className="min-w-[200px]">
                                Show More ({archives.length - limit} remaining)
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
