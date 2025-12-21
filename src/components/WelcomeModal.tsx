import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { ChevronRight, ChevronLeft, Flame, Target, Map, Trophy } from "lucide-react";

interface WelcomeModalProps {
    open: boolean;
    onClose: () => void;
}

const slides = [
    {
        icon: Trophy,
        title: "Welcome to Your Second Brain RPG!",
        description: "Transform your life into an epic adventure. Complete quests, build habits, and level up your character as you achieve your goals.",
        color: "text-yellow-500"
    },
    {
        icon: Map,
        title: "Realms = Life Areas",
        description: "Create Realms for different parts of your life: Work, Health, Learning, Social. Each Realm has its own level and attribute (Wealth, Strength, Intellect, Charisma).",
        color: "text-blue-500"
    },
    {
        icon: Target,
        title: "Quests = Projects",
        description: "Big goals with milestones. Break down complex projects into steps, complete them to earn XP, and level up your Realms.",
        color: "text-purple-500"
    },
    {
        icon: Flame,
        title: "Daily Habits = Recurring Quests",
        description: "Build streaks and earn XP every day. Habits are the foundation of your character growth. Complete them daily, weekly, or on your own schedule.",
        color: "text-orange-500"
    }
];

export function WelcomeModal({ open, onClose }: WelcomeModalProps) {
    const [currentSlide, setCurrentSlide] = useState(0);

    const handleNext = () => {
        if (currentSlide < slides.length - 1) {
            setCurrentSlide(currentSlide + 1);
        } else {
            onClose();
        }
    };

    const handlePrev = () => {
        if (currentSlide > 0) {
            setCurrentSlide(currentSlide - 1);
        }
    };

    const handleSkip = () => {
        onClose();
    };

    const slide = slides[currentSlide];
    const Icon = slide.icon;

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl">
                <DialogTitle className="sr-only">Welcome Tour - {slide.title}</DialogTitle>
                <div className="flex flex-col items-center text-center space-y-6 py-6">
                    {/* Icon */}
                    <div className={`p-4 rounded-full bg-muted ${slide.color}`}>
                        <Icon className="w-12 h-12" />
                    </div>

                    {/* Title */}
                    <h2 className="text-3xl font-bold">{slide.title}</h2>

                    {/* Description */}
                    <p className="text-lg text-muted-foreground max-w-lg">
                        {slide.description}
                    </p>

                    {/* Progress Dots */}
                    <div className="flex gap-2">
                        {slides.map((_, index) => (
                            <div
                                key={index}
                                className={`h-2 w-2 rounded-full transition-all ${index === currentSlide
                                    ? "bg-primary w-8"
                                    : "bg-muted-foreground/30"
                                    }`}
                            />
                        ))}
                    </div>

                    {/* Navigation */}
                    <div className="flex items-center justify-between w-full pt-4">
                        <Button
                            variant="ghost"
                            onClick={handleSkip}
                            className="text-muted-foreground"
                        >
                            Skip Tour
                        </Button>

                        <div className="flex gap-2">
                            {currentSlide > 0 && (
                                <Button
                                    variant="outline"
                                    onClick={handlePrev}
                                    className="gap-2"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                    Back
                                </Button>
                            )}
                            <Button onClick={handleNext} className="gap-2">
                                {currentSlide === slides.length - 1 ? "Get Started" : "Next"}
                                {currentSlide < slides.length - 1 && <ChevronRight className="w-4 h-4" />}
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
