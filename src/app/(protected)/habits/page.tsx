"use client";

import { useGameStore } from "@/lib/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Flame, PlusCircle, Trash2, Trophy, Clock, Zap, Send, History } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Database } from "@/lib/database.types";
import { ChallengeModal } from "@/components/ChallengeModal";
import { FrequencySelector, type FrequencyConfig } from "@/components/FrequencySelector";
import { getHabitProgress, getStreakLabel, getCompletionRate, getLastUpdatedText } from "@/lib/api/habits";
import { Progress } from "@/components/ui/progress";
import { AlliesTracker } from "@/components/AlliesTracker";

type Habit = Database['public']['Tables']['habits']['Row'];

export default function HabitsPage() {
    const [createOpen, setCreateOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const { habits, areas, createHabit, completeHabit, backfillHabit, deleteHabit } = useGameStore();

    // Form state
    const [title, setTitle] = useState("");
    const [areaId, setAreaId] = useState("");
    const [xpReward, setXpReward] = useState("25");
    const [frequency, setFrequency] = useState<FrequencyConfig>({
        type: 'daily',
        count: 1,
        period: 'day'
    });

    const [challengeData, setChallengeData] = useState({
        open: false,
        title: "",
        xpReward: 25,
        linkedAreaId: "",
        habitId: "" // Add habitId to track which habit is being shared
    });

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        await createHabit(title, areaId, parseInt(xpReward) || 25, frequency);

        setLoading(false);
        setCreateOpen(false);
        setTitle("");
        setAreaId("");
        setXpReward("25");
        setFrequency({ type: 'daily', count: 1, period: 'day' });
    };

    const getAreaForHabit = (habit: Habit) => {
        return areas.find(a => a.id === habit.linked_area_id);
    };

    const isCompletedToday = (habit: Habit) => {
        const today = new Date().toISOString().split('T')[0];
        return habit.last_completed_date === today;
    };

    return (
        <div className="max-w-6xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                        <Flame className="w-6 h-6 text-orange-500" />
                        Daily Habits
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Build streaks and earn XP every day. Habits reset at midnight.
                    </p>
                </div>

                <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                    <DialogTrigger asChild>
                        <Button className="gap-2">
                            <PlusCircle className="w-4 h-4" />
                            New Habit
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Create Daily Habit</DialogTitle>
                            <DialogDescription>
                                Set up a recurring habit to track every day.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleCreate} className="space-y-4 py-4">
                            <div className="grid gap-2">
                                <Label>Habit Name</Label>
                                <Input
                                    placeholder="e.g. Exercise, Read, Meditate"
                                    value={title}
                                    onChange={e => setTitle(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label>Linked Realm</Label>
                                <Select value={areaId} onValueChange={setAreaId} required>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select Realm" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {areas.map(area => (
                                            <SelectItem key={area.id} value={area.id}>
                                                {area.title}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <FrequencySelector value={frequency} onChange={setFrequency} />

                            <div className="grid gap-2">
                                <Label>XP Reward</Label>
                                <Select value={xpReward} onValueChange={setXpReward}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="10">10 XP (Easy)</SelectItem>
                                        <SelectItem value="25">25 XP (Medium)</SelectItem>
                                        <SelectItem value="35">35 XP (Weekly)</SelectItem>
                                        <SelectItem value="50">50 XP (Hard)</SelectItem>
                                        <SelectItem value="100">100 XP (Monthly)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <Button type="submit" className="w-full" disabled={loading}>
                                {loading ? "Creating..." : "Create Habit"}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {habits.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-lg bg-muted/10 text-center">
                    <Flame className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
                    <h3 className="text-lg font-medium">No Daily Habits Yet</h3>
                    <p className="text-muted-foreground mb-4 max-w-md">
                        Create habits to build streaks and earn XP every day.
                    </p>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {habits.map((habit) => {
                        const area = getAreaForHabit(habit);
                        const completedToday = isCompletedToday(habit);

                        return (
                            <Card
                                key={habit.id}
                                className={cn(
                                    "transition-all hover:shadow-md group",
                                    completedToday && "bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/30"
                                )}
                            >
                                <CardHeader className="pb-2">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <Checkbox
                                                checked={completedToday}
                                                onCheckedChange={() => completeHabit(habit.id)}
                                                className="h-6 w-6"
                                            />
                                            <CardTitle className={cn(
                                                "text-base font-bold",
                                                completedToday && "line-through text-muted-foreground"
                                            )}>
                                                {habit.title}
                                            </CardTitle>
                                        </div>
                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-muted-foreground hover:text-primary"
                                                onClick={() => setChallengeData({
                                                    open: true,
                                                    title: habit.title,
                                                    xpReward: habit.xp_reward || 25,
                                                    linkedAreaId: habit.linked_area_id || "",
                                                    habitId: habit.id // Pass the habit ID
                                                })}
                                                title="Challenge Friend"
                                            >
                                                <Send className="w-3.5 h-3.5" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                onClick={() => deleteHabit(habit.id)}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        {area && (
                                            <Badge variant="outline" className="text-[10px]">
                                                {area.title}
                                            </Badge>
                                        )}
                                        {/* Frequency badge */}
                                        <Badge variant="secondary" className="text-[10px]">
                                            {habit.frequency_type === 'daily' && '📅 Daily'}
                                            {habit.frequency_type === 'weekly' && `📅 ${habit.frequency_count}x/week`}
                                            {habit.frequency_type === 'monthly' && `📅 ${habit.frequency_count}x/month`}
                                            {habit.frequency_type === 'custom' && `📅 ${habit.frequency_count}x/${habit.frequency_period}`}
                                        </Badge>
                                        {habit.target_minutes && (
                                            <Badge variant="secondary" className="text-[10px]">
                                                <Clock className="w-2.5 h-2.5 mr-1" />
                                                {habit.target_minutes} min
                                            </Badge>
                                        )}
                                        <Badge className="text-[10px] bg-primary/10 text-primary">
                                            <Zap className="w-2.5 h-2.5 mr-1" />
                                            +{habit.xp_reward} XP
                                        </Badge>
                                    </div>

                                    {/* Progress bar for weekly/monthly habits */}
                                    {habit.frequency_type !== 'daily' && (
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="text-muted-foreground">{getHabitProgress(habit)}</span>
                                                <span className="font-medium">
                                                    {Math.round((habit.current_period_completions / habit.frequency_count) * 100)}%
                                                </span>
                                            </div>
                                            <Progress
                                                value={(habit.current_period_completions / habit.frequency_count) * 100}
                                                className="h-1.5"
                                            />
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between text-sm">
                                        <div className="flex items-center gap-1">
                                            <Flame className={cn(
                                                "w-4 h-4",
                                                habit.streak > 0 ? "text-orange-500" : "text-muted-foreground"
                                            )} />
                                            <span className={cn(
                                                "font-bold",
                                                habit.streak > 0 ? "text-orange-500" : "text-muted-foreground"
                                            )}>
                                                {habit.streak} {getStreakLabel(habit)}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {habit.best_streak > 0 && (
                                                <div className="flex items-center gap-1 text-muted-foreground text-xs">
                                                    <Trophy className="w-3 h-3" />
                                                    Best: {habit.best_streak}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Last Updated */}
                                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                                        <span>Last updated: {getLastUpdatedText(habit)}</span>
                                        {!completedToday && habit.streak === 0 && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 text-xs gap-1 text-primary hover:text-primary"
                                                onClick={() => backfillHabit(habit.id)}
                                            >
                                                <History className="w-3 h-3" />
                                                Backfill
                                            </Button>
                                        )}
                                    </div>

                                    {/* Statistics */}
                                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                                        <div className="flex gap-3">
                                            <span>✓ {habit.total_completions || 0} total</span>
                                            {(habit.total_missed || 0) > 0 && (
                                                <span>⚠️ {habit.total_missed} missed</span>
                                            )}
                                        </div>
                                        <span className="font-medium">{getCompletionRate(habit)}% rate</span>
                                    </div>

                                    {/* Allies Tracker */}
                                    <AlliesTracker
                                        habitId={habit.id}
                                        userStreak={habit.streak}
                                        userCompletions={habit.total_completions || 0}
                                    />
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            <ChallengeModal
                open={challengeData.open}
                onOpenChange={(open) => setChallengeData(prev => ({ ...prev, open }))}
                title={challengeData.title}
                xpReward={challengeData.xpReward}
                linkedAreaId={challengeData.linkedAreaId}
                habitId={challengeData.habitId}
            />
        </div>
    );
}
