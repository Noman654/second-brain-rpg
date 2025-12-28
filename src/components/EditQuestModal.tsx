"use client";

import { useState } from "react";
import { useGameStore } from "@/lib/store";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, CheckCircle2 } from "lucide-react";
import type { Database } from "@/lib/database.types";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";

type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'EPIC';
type Project = Database['public']['Tables']['projects']['Row'];
type Milestone = Database['public']['Tables']['milestones']['Row'];

interface EditQuestModalProps {
    project: Project;
    milestones: Milestone[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function EditQuestModal({ project, milestones, open, onOpenChange }: EditQuestModalProps) {
    const { updateProject, addMilestone, deleteMilestone, updateMilestone, areas } = useGameStore();
    const [title, setTitle] = useState(project.title);
    const [areaId, setAreaId] = useState(project.linked_area_id || "none");
    const [difficulty, setDifficulty] = useState<Difficulty>(project.difficulty as Difficulty);
    const [deadline, setDeadline] = useState(project.deadline ? project.deadline.split('T')[0] : "");
    const [loading, setLoading] = useState(false);

    const [newMilestoneText, setNewMilestoneText] = useState("");
    const [addingMilestone, setAddingMilestone] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        const xpMap: Record<Difficulty, number> = {
            'EASY': 50,
            'MEDIUM': 100,
            'HARD': 200,
            'EPIC': 500
        };

        await updateProject(project.id, {
            title,
            linked_area_id: areaId === "none" ? null : areaId,
            difficulty,
            deadline: deadline ? new Date(deadline).toISOString() : null,
            xp_reward: xpMap[difficulty]
        });

        setLoading(false);
        onOpenChange(false);
    };

    const handleAddMilestone = async () => {
        if (!newMilestoneText.trim()) return;
        setAddingMilestone(true);
        await addMilestone(project.id, newMilestoneText.trim());
        setNewMilestoneText("");
        setAddingMilestone(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[550px] max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Edit Quest</DialogTitle>
                    <DialogDescription>
                        Modify your quest details and manage tasks.
                    </DialogDescription>
                </DialogHeader>

                <ScrollArea className="flex-1 pr-4">
                    <div className="space-y-6 py-4">
                        <form id="edit-quest-form" onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="title">Quest Title</Label>
                                <Input
                                    id="title"
                                    value={title}
                                    onChange={e => setTitle(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label>Linked Realm</Label>
                                    <Select value={areaId} onValueChange={setAreaId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select Area" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">None</SelectItem>
                                            {areas.map(area => (
                                                <SelectItem key={area.id} value={area.id}>
                                                    {area.title}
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
                                />
                            </div>
                        </form>

                        <Separator />

                        <div className="space-y-4">
                            <Label className="text-base flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4" />
                                Quest Tasks (Milestones)
                            </Label>

                            <div className="space-y-3">
                                {milestones.map((milestone) => (
                                    <div key={milestone.id} className="flex items-center gap-2 group">
                                        <Input
                                            value={milestone.text}
                                            onChange={(e) => updateMilestone(milestone.id, project.id, e.target.value)}
                                            className="h-8 text-sm"
                                        />
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={() => deleteMilestone(milestone.id, project.id)}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ))}

                                <div className="flex items-center gap-2 pt-2">
                                    <Input
                                        placeholder="Add new task..."
                                        value={newMilestoneText}
                                        onChange={(e) => setNewMilestoneText(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddMilestone())}
                                        className="h-8 text-sm"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-8 w-8 shrink-0"
                                        onClick={handleAddMilestone}
                                        disabled={addingMilestone || !newMilestoneText.trim()}
                                    >
                                        <Plus className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </ScrollArea>

                <div className="pt-4 border-t mt-auto">
                    <Button form="edit-quest-form" type="submit" className="w-full" disabled={loading}>
                        {loading ? "Saving..." : "Save All Changes"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
