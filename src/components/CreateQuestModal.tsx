
"use client";

import { useState, useEffect } from "react";
import { useGameStore } from "@/lib/store";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PlusCircle, Wand2, Loader2, Sparkles, ArrowLeft } from "lucide-react";
import { useWebLLM } from "@/components/providers/WebLLMProvider";
import { QUEST_TEMPLATES, TEMPLATE_CATEGORIES, type QuestTemplate, type QuestCategory } from "@/lib/quest-templates";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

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
    const [showTemplates, setShowTemplates] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<QuestCategory>('learning');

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

        // Use Cloud API, so no need to check isModelLoaded strictly, 
        // but we can check if we are in "cloud mode" if we had a toggle. 
        // For now, we default to Cloud 4b as requested.

        setIsThinking(true);
        try {
            // Specialized System Prompt for Quest Generation
            const systemPrompt = `You are an expert Quest Designer and Project Manager for a gamified productivity app.
Your goal is to break down a main quest (task) into actionable milestones.

Rules:
1. Determine the count based on complexity (typically 3-8).
2. **CRITICAL**: Group related actions into single High-Level Milestones.
   - Example: Instead of "Write Intro", "Write Body", "Write Conclusion", use ONE milestone: "Draft the Full Content".
   - Example: Instead of "Proofread", "Edit", "Format", use ONE milestone: "Review and Polish".
3. Return ONLY the list of milestones (one per line).
4. No numbering, no bullet points.
5. If the task is trivial, strictly reply: "No breakdown needed".`;

            const userPrompt = `Break down this quest: "${title}"`;

            const response = await fetch('/api/ollama', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: 'gemma3:4b-cloud',
                    messages: [
                        { role: 'user', content: userPrompt }
                    ],
                    system: systemPrompt
                })
            });

            const data = await response.json();
            if (data.error) throw new Error(data.error);

            const result = data.message?.content || "";
            console.log("AI Response:", result);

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
                .map((line: string) => line.trim())
                .filter((line: string) => line.length > 0)
                .map((line: string) => line.replace(/^[-*•\d\.]+\s+/, '')) // Remove bullets/numbers if AI added them
                .filter((line: string) => line.length > 0);

            if (tasks.length === 0) {
                // If parsing failed or empty, fallback
                throw new Error("No tasks found");
            }

            setMilestonesText(tasks.join('\n'));
        } catch (error) {
            console.error("Failed to breakdown task:", error);
            // Fallback
            setMilestonesText("Research requirements\nCreate project draft\nReview and finalize");
        } finally {
            setIsThinking(false);
        }
    };

    const applyTemplate = async (template: QuestTemplate) => {
        // Set form values from template
        setTitle(template.title);
        setDifficulty(template.suggestedDifficulty);

        // Find matching area if suggested
        if (template.suggestedArea) {
            const matchingArea = areas.find(a =>
                a.associated_attribute.toLowerCase() === template.suggestedArea?.toLowerCase()
            );
            if (matchingArea) {
                setAreaId(matchingArea.id);
            }
        }

        // Generate milestones using AI (Cloud)
        setShowTemplates(false);
        setIsThinking(true);

        try {
            const systemPrompt = `You are an expert Quest Designer. 
Your goal is to generate specific milestones for a quest template.
Rules:
1. Return ONLY the list of milestones.
2. One milestone per line.
3. No numbering or bullets.`;

            const response = await fetch('/api/ollama', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: 'gemma3:4b-cloud',
                    messages: [
                        { role: 'user', content: template.aiPrompt }
                    ],
                    system: systemPrompt
                })
            });

            const data = await response.json();
            if (data.error) throw new Error(data.error);
            const result = data.message?.content || "";

            const tasks = result
                .split('\n')
                .map((line: string) => line.trim())
                .filter((line: string) => line.length > 0)
                .map((line: string) => line.replace(/^[-*•\d\.]+\s+/, ''))
                .filter((line: string) => line.length > 0);

            if (tasks.length > 0) {
                setMilestonesText(tasks.join('\n'));
            } else {
                // Use default milestones if AI fails
                setMilestonesText(template.defaultMilestones.join('\n'));
            }
        } catch (error) {
            console.error("Failed to generate milestones:", error);
            setMilestonesText(template.defaultMilestones.join('\n'));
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
            <DialogContent className="sm:max-w-[700px] max-h-[85vh]">
                <DialogHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <DialogTitle>
                                {showTemplates ? "Choose a Quest Template" : "Create New Quest"}
                            </DialogTitle>
                            <DialogDescription>
                                {showTemplates
                                    ? "Select a template to get started quickly with AI-generated milestones"
                                    : "Create a new quest and link it to a Realm to earn attribute points when completed."
                                }
                            </DialogDescription>
                        </div>
                        {!showTemplates && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowTemplates(true)}
                                className="gap-2"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                Templates
                            </Button>
                        )}
                    </div>
                </DialogHeader>

                {showTemplates ? (
                    <div className="py-4">
                        <Tabs value={selectedCategory} onValueChange={(v) => setSelectedCategory(v as QuestCategory)}>
                            <TabsList className="grid w-full grid-cols-5">
                                {TEMPLATE_CATEGORIES.map(cat => (
                                    <TabsTrigger key={cat.id} value={cat.id} className="text-xs">
                                        <span className="mr-1">{cat.icon}</span>
                                        {cat.label}
                                    </TabsTrigger>
                                ))}
                            </TabsList>

                            {TEMPLATE_CATEGORIES.map(category => (
                                <TabsContent key={category.id} value={category.id} className="mt-4">
                                    <div className="grid gap-3 max-h-[50vh] overflow-y-auto pr-2">
                                        {QUEST_TEMPLATES
                                            .filter(t => t.category === category.id)
                                            .map(template => (
                                                <Card
                                                    key={template.id}
                                                    className="cursor-pointer hover:border-primary transition-colors"
                                                    onClick={() => applyTemplate(template)}
                                                >
                                                    <CardHeader className="pb-3">
                                                        <div className="flex items-start justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-2xl">{template.icon}</span>
                                                                <div>
                                                                    <CardTitle className="text-base">{template.title}</CardTitle>
                                                                    <CardDescription className="text-xs mt-1">
                                                                        {template.description}
                                                                    </CardDescription>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </CardHeader>
                                                    <CardContent className="pt-0">
                                                        <div className="flex items-center gap-2">
                                                            <Badge variant="secondary" className="text-xs">
                                                                {template.suggestedDifficulty}
                                                            </Badge>
                                                            {template.suggestedArea && (
                                                                <Badge variant="outline" className="text-xs">
                                                                    {template.suggestedArea}
                                                                </Badge>
                                                            )}
                                                            <Sparkles className="w-3 h-3 ml-auto text-muted-foreground" />
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            ))}
                                    </div>

                                    <Button
                                        variant="outline"
                                        className="w-full mt-4"
                                        onClick={() => setShowTemplates(false)}
                                    >
                                        Create Custom Quest
                                    </Button>
                                </TabsContent>
                            ))}
                        </Tabs>
                    </div>
                ) : (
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
                )}
            </DialogContent>
        </Dialog>
    );
}
