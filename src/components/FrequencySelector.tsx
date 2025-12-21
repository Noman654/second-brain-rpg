"use client";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface FrequencyConfig {
    type: 'daily' | 'weekly' | 'monthly' | 'custom';
    count: number;
    period: 'day' | 'week' | 'month';
}

interface FrequencySelectorProps {
    value: FrequencyConfig;
    onChange: (config: FrequencyConfig) => void;
    className?: string;
}

export function FrequencySelector({ value, onChange, className }: FrequencySelectorProps) {
    const [selectedType, setSelectedType] = useState<'daily' | 'weekly' | 'monthly' | 'custom'>(value.type);

    const handleTypeChange = (type: 'daily' | 'weekly' | 'monthly' | 'custom') => {
        setSelectedType(type);

        // Set sensible defaults based on type
        if (type === 'daily') {
            onChange({ type: 'daily', count: 1, period: 'day' });
        } else if (type === 'weekly') {
            onChange({ type: 'weekly', count: 3, period: 'week' });
        } else if (type === 'monthly') {
            onChange({ type: 'monthly', count: 4, period: 'month' });
        } else {
            // Custom - keep current values or set defaults
            onChange({ type: 'custom', count: value.count || 2, period: value.period || 'week' });
        }
    };

    const handleCountChange = (count: string) => {
        onChange({ ...value, count: parseInt(count) || 1 });
    };

    const handlePeriodChange = (period: 'day' | 'week' | 'month') => {
        onChange({ ...value, period });
    };

    return (
        <div className={cn("space-y-3", className)}>
            <div className="space-y-2">
                <Label>Frequency</Label>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => handleTypeChange('daily')}
                        className={cn(
                            "flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all",
                            selectedType === 'daily'
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "bg-muted hover:bg-muted/80 text-muted-foreground"
                        )}
                    >
                        Daily
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTypeChange('weekly')}
                        className={cn(
                            "flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all",
                            selectedType === 'weekly'
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "bg-muted hover:bg-muted/80 text-muted-foreground"
                        )}
                    >
                        Weekly
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTypeChange('custom')}
                        className={cn(
                            "flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all",
                            selectedType === 'custom'
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "bg-muted hover:bg-muted/80 text-muted-foreground"
                        )}
                    >
                        Custom
                    </button>
                </div>
            </div>

            {/* Progressive disclosure: Show additional options for weekly and custom */}
            {(selectedType === 'weekly' || selectedType === 'custom') && (
                <div className="flex items-center gap-2 text-sm animate-in slide-in-from-top-2 duration-200">
                    <span className="text-muted-foreground">Complete</span>
                    <Select value={value.count.toString()} onValueChange={handleCountChange}>
                        <SelectTrigger className="w-20 h-9">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                                <SelectItem key={num} value={num.toString()}>
                                    {num}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <span className="text-muted-foreground">times per</span>
                    {selectedType === 'custom' ? (
                        <Select value={value.period} onValueChange={handlePeriodChange}>
                            <SelectTrigger className="w-24 h-9">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="day">Day</SelectItem>
                                <SelectItem value="week">Week</SelectItem>
                                <SelectItem value="month">Month</SelectItem>
                            </SelectContent>
                        </Select>
                    ) : (
                        <span className="font-medium">week</span>
                    )}
                </div>
            )}

            {selectedType === 'monthly' && (
                <div className="flex items-center gap-2 text-sm animate-in slide-in-from-top-2 duration-200">
                    <span className="text-muted-foreground">Complete</span>
                    <Select value={value.count.toString()} onValueChange={handleCountChange}>
                        <SelectTrigger className="w-20 h-9">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20].map((num) => (
                                <SelectItem key={num} value={num.toString()}>
                                    {num}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <span className="text-muted-foreground">times per</span>
                    <span className="font-medium">month</span>
                </div>
            )}
        </div>
    );
}
