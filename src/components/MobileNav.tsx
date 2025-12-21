"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Sword, Flame, Target, Users, BookOpen, Archive, LogOut, User, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const NAV_ITEMS = [
    { label: "Quests", icon: Sword, href: "/", description: "Active Projects" },
    { label: "Daily Habits", icon: Flame, href: "/habits", description: "Recurring Tasks" },
    { label: "Realms", icon: Target, href: "/areas", description: "Areas of Responsibility" },
    { label: "Social Hub", icon: Users, href: "/social", description: "Friends & Leaderboard" },
    { label: "Library", icon: BookOpen, href: "/resources", description: "Resources & Notes" },
    { label: "Graveyard", icon: Archive, href: "/archives", description: "Completed Achievements" },
];

export function MobileNav() {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();
    const { user, signOut } = useAuth();

    return (
        <div className="md:hidden flex items-center">
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="md:hidden">
                        <Menu className="w-6 h-6" />
                    </Button>
                </SheetTrigger>
                <SheetContent
                    side="left"
                    className="w-72 p-0 flex flex-col"
                >
                    <div className="p-6 flex items-center border-b">
                        <LayoutDashboard className="w-6 h-6 text-primary mr-2" />
                        <SheetTitle className="font-bold text-lg tracking-tight">Second Brain RPG</SheetTitle>
                    </div>

                    <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                        {NAV_ITEMS.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setOpen(false)}
                                className={cn(
                                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-all active:bg-secondary",
                                    pathname === item.href ? "bg-secondary font-medium ring-1 ring-border" : "text-muted-foreground"
                                )}
                            >
                                <item.icon className={cn("w-5 h-5", pathname === item.href ? "text-primary" : "text-muted-foreground")} />
                                <div>
                                    <div className={cn("text-sm", pathname === item.href ? "text-foreground" : "")}>{item.label}</div>
                                </div>
                            </Link>
                        ))}
                    </nav>

                    <div className="p-4 border-t space-y-3">
                        <div className="flex items-center gap-3 px-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                                <User className="w-4 h-4 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">
                                    {user?.email?.split('@')[0] || 'Adventurer'}
                                </p>
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                signOut();
                                setOpen(false);
                            }}
                            className="w-full justify-start text-muted-foreground active:text-foreground"
                        >
                            <LogOut className="w-4 h-4 mr-2" />
                            Sign Out
                        </Button>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}
