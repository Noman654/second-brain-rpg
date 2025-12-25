
"use client";

import { useState, useEffect } from "react";
import { useGameStore } from "@/lib/store";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PlusCircle, Wand2, Loader2 } from "lucide-react";
import { useWebLLM } from "@/components/providers/WebLLMProvider";

// Define the Difficulty type if not imported
type Difficulty = "EASY" | "MEDIUM" | "HARD" | "EPIC";

export function CreateQuestModal() {
    const [open, setOpen] = useState(false);
    const { createProject, areas } = useGameStore();
    const { generateResponse, isModelLoaded, isLoading: isModelLoading, progress: downloadProgress, loadModel } = useWebLLM();

    const [title, setTitle] = useState("");
    const [areaId, setAreaId] = useState("");
    const [difficulty, setDifficulty] = useState<Difficulty>("EASY");
    const [milestonesText, setMilestonesText] = useState("");
    const [deadline, setDeadline] = useState("");
    const [loading, setLoading] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState("");

    // RPG-themed loading messages
    const loadingMessages = [
        "Consulting the Archives...",
        "Rolling for Intelligence check...",
        "Summoning task spirits...",
        "Decoding ancient scrolls...",
        "Calculated XP reward...",
        "Mapping the quest path..."
    ];

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isThinking) {
            setLoadingMessage(loadingMessages[0]);
            let index = 0;
            interval = setInterval(() => {
                index = (index + 1) % loadingMessages.length;
                setLoadingMessage(loadingMessages[index]);
            }, 2500);
        }
        return () => clearInterval(interval);
    }, [isThinking]);

    const handleBreakdown = async () => {
        if (!title.trim()) return;
        if (!isModelLoaded) return;

        setIsThinking(true);
        try {
            // Ultra-simple prompt for small model
            // const prompt = `Break down the task "${title}" into 3 - 10 concise, actionable sub - tasks.Return ONLY a Milestone strings like  'milestone 1 \n milestone 2 \n milestone 3'.`;
            const prompt = `Break the task '${title}' into 3-10 short milestones. \n Return ONLY the milestone names, one per line. No Numbering, no labels, no explanations, no extra text`;
            // const prompt1 = `List 3-10 steps to: ${title}`;

            const result = await generateResponse([
                { role: "user", content: prompt }
            ]);

            console.log("Raw AI response:", result);

            // Check if AI says no breakdown needed
            if (result.toLowerCase().includes('no breakdown needed') ||
                result.toLowerCase().includes("doesn't need") ||
                result.toLowerCase().includes('simple enough')) {
                setMilestonesText(""); // Clear milestones if task is simple
                return;
            }

            // Parse multiline response - each line is a task
            const tasks = result
                .split('\n')
                .map(line => line.trim())
                .filter(line => line.length > 0)
                .map(line => line.replace(/^[-*•\d\.]+\s+/, '')) // Remove bullets/numbers
                .filter(line => line.length > 0);

            if (tasks.length === 0) {
                throw new Error("No tasks found");
            }

            setMilestonesText(tasks.join('\n'));
        } catch (error) {
            console.error("Failed to breakdown task:", error);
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
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleBreakdown}
                                    disabled={isThinking || !title}
                                    className="h-8 gap-2 text-muted-foreground hover:text-foreground"
                                >
                                    {isThinking ? (
                                        <>
                                            <Loader2 className="h-3 w-3 animate-spin" />
                                            Generating...
                                        </>
                                    ) : (
                                        <>
                                            <Wand2 className="h-3 w-3" />
                                            Generate Sub-tasks
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                        <div className="relative">
                            <Textarea
                                placeholder={isThinking ? loadingMessage : "- API Setup\n- Auth Implementation\n- Database Schema"}
                                value={milestonesText}
                                onChange={e => setMilestonesText(e.target.value)}
                                className="min-h-[100px] transition-all"
                                disabled={isThinking}
                            />
                            {isThinking && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <p className="text-sm text-muted-foreground animate-pulse bg-background/80 px-4 py-2 rounded-md">
                                        {loadingMessage}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>


                    <Button type="submit" className="w-full" disabled={loading || isThinking}>
                        {loading ? "Creating..." : "Accept Quest"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
