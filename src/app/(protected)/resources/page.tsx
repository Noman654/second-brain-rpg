'use client';

import { useState } from 'react';
import { useGameStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from "@/lib/utils";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
    Library,
    Plus,
    Tag,
    Trash2,
    BookOpen,
    Search,
    FileText,
    ExternalLink,
    MapPin,
    ChevronDown,
    ChevronUp
} from 'lucide-react';

export default function ResourcesPage() {
    const { resources, areas, createResource, deleteResource } = useGameStore();
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());

    // Form state
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [link, setLink] = useState('');
    const [linkedAreaId, setLinkedAreaId] = useState<string>('none');
    const [tagsString, setTagsString] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !content.trim()) return;

        setIsSubmitting(true);
        try {
            const tags = tagsString
                .split(',')
                .map((t) => t.trim())
                .filter((t) => t.length > 0);

            await createResource(
                title,
                content,
                tags,
                link.trim() || undefined,
                linkedAreaId === 'none' ? undefined : linkedAreaId
            );

            // Reset and close
            setTitle('');
            setContent('');
            setLink('');
            setLinkedAreaId('none');
            setTagsString('');
            setIsCreateOpen(false);
        } catch (error) {
            console.error('Failed to create resource:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Are you sure you want to delete this resource?')) {
            await deleteResource(id);
        }
    };

    const toggleExpanded = (id: string) => {
        const newExpanded = new Set(expandedCards);
        if (newExpanded.has(id)) {
            newExpanded.delete(id);
        } else {
            newExpanded.add(id);
        }
        setExpandedCards(newExpanded);
    };

    const getAreaTitle = (areaId: string | null) => {
        if (!areaId) return null;
        return areas.find(a => a.id === areaId)?.title;
    };

    const filteredResources = resources.filter(resource =>
        resource.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        resource.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                        <Library className="w-6 h-6 text-primary" />
                        Library
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Repository of knowledge, notes, and references. Supports markdown formatting.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Search resources..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 w-64 h-9"
                        />
                    </div>
                    <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                        <DialogTrigger asChild>
                            <Button size="sm">
                                <Plus className="w-4 h-4 mr-2" />
                                Add Resource
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                                <DialogTitle>Add New Resource</DialogTitle>
                                <p className="text-sm text-muted-foreground">Supports markdown formatting (headings, lists, code blocks, etc.)</p>
                            </DialogHeader>
                            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Title</label>
                                    <Input
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        placeholder="e.g. React Patterns"
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Link (Optional)</label>
                                        <Input
                                            value={link}
                                            onChange={(e) => setLink(e.target.value)}
                                            placeholder="https://..."
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Realm (Optional)</label>
                                        <Select value={linkedAreaId} onValueChange={setLinkedAreaId}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select Realm" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">None (Independent)</SelectItem>
                                                {areas.map((area) => (
                                                    <SelectItem key={area.id} value={area.id}>
                                                        {area.title}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Content / Notes (Markdown supported)</label>
                                    <Textarea
                                        value={content}
                                        onChange={(e) => setContent(e.target.value)}
                                        placeholder="# Heading&#10;&#10;- Bullet point&#10;- Another point&#10;&#10;**Bold text** and *italic text*&#10;&#10;```javascript&#10;const code = 'example';&#10;```"
                                        className="min-h-[200px] font-mono text-sm"
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Tags (comma separated)</label>
                                    <Input
                                        value={tagsString}
                                        onChange={(e) => setTagsString(e.target.value)}
                                        placeholder="frontend, react, notes"
                                    />
                                </div>

                                <div className="flex justify-end gap-3 mt-6">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => setIsCreateOpen(false)}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? 'Saving...' : 'Save Resource'}
                                    </Button>
                                </div>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* Content */}
            {resources.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-lg bg-muted/10 text-center">
                    <BookOpen className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
                    <h3 className="text-lg font-medium">Your Library is Empty</h3>
                    <p className="text-muted-foreground mb-4 max-w-md">
                        Start building your personal knowledge base by adding notes, references, and resources.
                    </p>
                    <Button onClick={() => setIsCreateOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        Add First Resource
                    </Button>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {filteredResources.map((resource) => {
                        const isExpanded = expandedCards.has(resource.id);
                        return (
                            <Card key={resource.id} className={cn(
                                "flex flex-col transition-all hover:shadow-lg border-l-4 border-l-primary/50 group"
                            )}>
                                <CardHeader className="pb-3">
                                    <div className="flex justify-between items-start gap-4">
                                        <CardTitle className="text-lg font-bold leading-tight flex-1">
                                            {resource.link ? (
                                                <a href={resource.link} target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors flex items-center gap-2">
                                                    {resource.title}
                                                    <ExternalLink className="w-3.5 h-3.5 opacity-50" />
                                                </a>
                                            ) : (
                                                resource.title
                                            )}
                                        </CardTitle>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDelete(resource.id);
                                            }}
                                            className="h-8 w-8 text-muted-foreground hover:text-destructive transition-colors shrink-0"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {resource.linked_area_id && (
                                            <Badge variant="outline" className="text-[10px] h-5 bg-secondary/50 font-medium border-primary/20 text-primary">
                                                <MapPin className="w-3 h-3 mr-1" />
                                                {getAreaTitle(resource.linked_area_id)}
                                            </Badge>
                                        )}
                                        {resource.tags?.map((tag) => (
                                            <Badge key={tag} variant="secondary" className="text-[10px] h-5">
                                                <Tag className="w-3 h-3 mr-1 opacity-50" />
                                                {tag}
                                            </Badge>
                                        ))}
                                    </div>
                                </CardHeader>
                                <CardContent className="flex-1 py-2">
                                    <div className={cn(
                                        "prose prose-sm dark:prose-invert max-w-none",
                                        "prose-headings:font-bold prose-headings:text-foreground",
                                        "prose-p:text-muted-foreground prose-p:leading-relaxed",
                                        "prose-a:text-primary prose-a:no-underline hover:prose-a:underline",
                                        "prose-code:text-primary prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none",
                                        "prose-pre:bg-muted prose-pre:border prose-pre:border-border",
                                        "prose-ul:text-muted-foreground prose-ol:text-muted-foreground",
                                        "prose-li:text-muted-foreground",
                                        "prose-strong:text-foreground prose-strong:font-semibold",
                                        "prose-blockquote:border-l-primary prose-blockquote:text-muted-foreground",
                                        !isExpanded && "line-clamp-6"
                                    )}>
                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                            {resource.content || ''}
                                        </ReactMarkdown>
                                    </div>
                                    {(resource.content?.length || 0) > 300 && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => toggleExpanded(resource.id)}
                                            className="mt-2 h-7 text-xs gap-1 text-primary hover:text-primary"
                                        >
                                            {isExpanded ? (
                                                <>
                                                    <ChevronUp className="w-3 h-3" />
                                                    Show less
                                                </>
                                            ) : (
                                                <>
                                                    <ChevronDown className="w-3 h-3" />
                                                    Show more
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </CardContent>
                                <CardFooter className="pt-3 pb-3 text-xs text-muted-foreground flex justify-between items-center border-t bg-muted/10 mt-auto">
                                    <span className="flex items-center gap-1.5">
                                        <FileText className="w-3 h-3" />
                                        {new Date(resource.created_at).toLocaleDateString()}
                                    </span>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
