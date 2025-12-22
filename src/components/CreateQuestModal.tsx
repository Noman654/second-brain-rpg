"use client";

import { useState } from "react";
import { useGameStore } from "@/lib/store";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PlusCircle, Wand2, Loader2 } from "lucide-react";
import { useWebLLM } from "@/components/providers/WebLLMProvider";

type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'EPIC';

export function CreateQuestModal() {
    const [open, setOpen] = useState(false);
    const { createProject, areas } = useGameStore();
    const { generateResponse, engine, isLoading: isModelLoading, progress: downloadProgress, loadModel } = useWebLLM();

    const [title, setTitle] = useState("");
    const [areaId, setAreaId] = useState("");
    const [difficulty, setDifficulty] = useState<Difficulty>("EASY");
    const [milestonesText, setMilestonesText] = useState("");
    const [deadline, setDeadline] = useState("");
    const [loading, setLoading] = useState(false);
    const [isThinking, setIsThinking] = useState(false);

    const handleBreakdown = async () => {
        if (!title.trim()) return;
        if (!engine) return; // Button disabled or UI shows state usually, but safe guard.

        setIsThinking(true);
        try {
            const prompt = `Break down the task "${title}" into 3-5 concise, actionable sub-tasks. Return ONLY a JSON array of strings. Example: ["Step 1", "Step 2"]. Do not include markdown code blocks.`;
            const result = await generateResponse([
                { role: "user", content: prompt }
            ]);

            // Clean up potentially messy JSON
            const cleanJson = result.replace(/```json/g, '').replace(/```/g, '').trim();
            const tasks: string[] = JSON.parse(cleanJson);

            if (Array.isArray(tasks)) {
                setMilestonesText(tasks.join('\n'));
            }
        } catch (error) {
            console.error("Failed to breakdown task:", error);
            // Fallback for simple errors
            setMilestonesText("- Research requirements\n- Create project draft\n- Review and finalize");
        } finally {
            setIsThinking(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        // Parse milestones (one per line)
        const milestones = milestonesText
            .split('\n')
            .filter(line => line.trim().length > 0)
            .map(text => ({ text: text.trim() }));

        const xpMap: Record<Difficulty, number> = {
            'EASY': 50,
            'MEDIUM': 100,
            'HARD': 200,
            'EPIC': 500
        };

        await createProject(
            {
                title,
                linked_area_id: areaId || null,
                difficulty,
                deadline: deadline ? new Date(deadline).toISOString() : new Date(Date.now() + 86400000 * 7).toISOString(),
                xp_reward: xpMap[difficulty]
            },
            milestones
        );

        setLoading(false);
        setOpen(false);
        resetForm();
    };

    const resetForm = () => {
        setTitle("");
        setAreaId("");
        setDifficulty("EASY");
        setMilestonesText("");
        setDeadline("");
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="gap-2">
                    <PlusCircle className="w-4 h-4" />
                    New Quest
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>It&apos;s Dangerous to Go Alone</DialogTitle>
                    <DialogDescription>
                        Create a new quest. Link it to an element to gain attribute points.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2 scrollbar-thin">
                    <div className="grid gap-2">
                        <Label htmlFor="title">Quest Title</Label>
                        <Input
                            id="title"
                            placeholder="e.g. Build API Integration"
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label>Linked Realm (Area)</Label>
                            <Select value={areaId} onValueChange={setAreaId} required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Area" />
                                </SelectTrigger>
                                <SelectContent>
                                    {areas.map(area => (
                                        <SelectItem key={area.id} value={area.id}>
                                            {area.title} ({area.associated_attribute})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-2">
                            <Label>Difficulty</Label>
                            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)} required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Difficulty" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="EASY">Easy (+50 XP)</SelectItem>
                                    <SelectItem value="MEDIUM">Medium (+100 XP)</SelectItem>
                                    <SelectItem value="HARD">Hard (+200 XP)</SelectItem>
                                    <SelectItem value="EPIC">Epic (+500 XP)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label>Deadline</Label>
                        <Input
                            type="date"
                            value={deadline}
                            onChange={e => setDeadline(e.target.value)}
                            required
                        />
                    </div>

                    <div className="grid gap-2">
                        <div className="flex justify-between items-center">
                            <Label>Milestones (One per line)</Label>
                            <div className="flex gap-2 items-center">
                                {engine ? (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleBreakdown}
                                        disabled={isThinking || !title}
                                        className="h-6 text-xs gap-1 text-primary hover:text-primary/80"
                                    >
                                        {isThinking ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                                        Generate Sub-tasks
                                    </Button>
                                ) : (
                                    isModelLoading ? (
                                        <div className="flex items-center gap-2">
                                            <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                                            <span className="text-[10px] text-muted-foreground">
                                                Loading AI... {Math.round(downloadProgress)}%
                                            </span>
                                        </div>
                                    ) : (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => loadModel()}
                                            className="h-6 text-xs gap-1 border-dashed"
                                        >
                                            <Wand2 className="w-3 h-3" />
                                            Activate AI Helper
                                        </Button>
                                    )
                                )}
                            </div>
                        </div>
                        <Textarea
                            placeholder={!engine ? "Activate the AI helper above to auto-generate steps." : "- API Setup\n- Auth Implementation\n- Database Schema"}
                            value={milestonesText}
                            onChange={e => setMilestonesText(e.target.value)}
                            className="min-h-[100px]"
                            required
                        />
                    </div>

                    <Button type="submit" className="w-full" disabled={loading || isThinking}>
                        {loading ? "Creating..." : "Accept Quest"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog >
    );
}
