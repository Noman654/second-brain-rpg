import { getSupabaseClient } from '../supabase';
import type { Database } from '../database.types';

type HabitShare = {
    id: string;
    sender_id: string;
    recipient_id: string;
    sender_habit_id: string;
    recipient_habit_id: string | null;
    habit_title: string;
    shared_at: string;
    accepted_at: string | null;
    status: 'pending' | 'accepted' | 'declined';
};

// Get all shares for a specific habit with ally details (bidirectional)
export async function getHabitShares(habitId: string) {
    const supabase = getSupabaseClient();

    // Get shares where this habit is the sender (all statuses - we want to show pending ones we sent)
    const { data: senderShares } = await supabase
        .from('habit_shares')
        .select('*')
        .eq('sender_habit_id', habitId)
        .order('shared_at', { ascending: false });

    // Get shares where this habit is the recipient (ONLY accepted - we don't want to show pending ones we received)
    const { data: recipientShares } = await supabase
        .from('habit_shares')
        .select('*')
        .eq('recipient_habit_id', habitId)
        .eq('status', 'accepted')
        .order('shared_at', { ascending: false });

    const allShares = [...(senderShares || []), ...(recipientShares || [])];

    if (allShares.length === 0) return [];

    // Get all user IDs we need to look up (both senders and recipients)
    const userIds = new Set<string>();
    allShares.forEach(s => {
        userIds.add(s.sender_id);
        userIds.add(s.recipient_id);
    });

    const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username')
        .in('id', Array.from(userIds));

    // Get all related habit IDs
    const habitIds = new Set<string>();
    allShares.forEach(s => {
        if (s.sender_habit_id) habitIds.add(s.sender_habit_id);
        if (s.recipient_habit_id) habitIds.add(s.recipient_habit_id);
    });

    const { data: habits } = await supabase
        .from('habits')
        .select('id, user_id, streak, total_completions')
        .in('id', Array.from(habitIds));

    // Combine data
    return allShares.map(share => {
        // Determine if viewing as sender or recipient
        const isSenderView = share.sender_habit_id === habitId;

        // Get the "other" person's info
        const allyUserId = isSenderView ? share.recipient_id : share.sender_id;
        const allyHabitId = isSenderView ? share.recipient_habit_id : share.sender_habit_id;

        const profile = profiles?.find(p => p.id === allyUserId);
        const allyHabit = habits?.find(h => h.id === allyHabitId);

        return {
            ...share,
            recipientUsername: profile?.username || 'Unknown',
            recipientStreak: allyHabit?.streak || 0,
            recipientCompletions: allyHabit?.total_completions || 0,
            isSenderView
        };
    });
}

// Get all habits shared with you
export async function getReceivedShares(userId: string): Promise<HabitShare[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
        .from('habit_shares')
        .select('*')
        .eq('recipient_id', userId)
        .order('shared_at', { ascending: false });

    if (error) {
        console.error('Error fetching received shares:', error);
        return [];
    }
    return data || [];
}

// Create a habit share record
export async function createHabitShare(
    senderId: string,
    recipientId: string,
    habitId: string,
    habitTitle: string
): Promise<HabitShare | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
        .from('habit_shares')
        .insert({
            sender_id: senderId,
            recipient_id: recipientId,
            sender_habit_id: habitId,
            habit_title: habitTitle,
            status: 'pending'
        })
        .select()
        .single();

    if (error) {
        console.error('Error creating habit share:', error);
        return null;
    }
    return data;
}

// Update share when recipient accepts (link their created habit)
export async function acceptHabitShare(
    shareId: string,
    recipientHabitId: string
): Promise<HabitShare | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
        .from('habit_shares')
        .update({
            recipient_habit_id: recipientHabitId,
            accepted_at: new Date().toISOString(),
            status: 'accepted'
        })
        .eq('id', shareId)
        .select()
        .single();

    if (error) {
        console.error('Error accepting habit share:', error);
        return null;
    }
    return data;
}

// Get friends' progress on shared habits
export async function getSharedHabitProgress(habitId: string) {
    const supabase = getSupabaseClient();

    // Get all shares for this habit
    const { data: shares, error: sharesError } = await supabase
        .from('habit_shares')
        .select('*, recipient_habit_id')
        .eq('sender_habit_id', habitId)
        .eq('status', 'accepted')
        .not('recipient_habit_id', 'is', null);

    if (sharesError || !shares) {
        console.error('Error fetching shares:', sharesError);
        return [];
    }

    // Get the recipient habits' progress
    const habitIds = shares.map(s => s.recipient_habit_id).filter(Boolean);
    if (habitIds.length === 0) return [];

    const { data: habits, error: habitsError } = await supabase
        .from('habits')
        .select('id, user_id, streak, total_completions, last_completed_date')
        .in('id', habitIds);

    if (habitsError || !habits) {
        console.error('Error fetching habits:', habitsError);
        return [];
    }

    // Get user profiles for the recipients
    const userIds = habits.map(h => h.user_id);
    const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username')
        .in('id', userIds);

    if (profilesError || !profiles) {
        console.error('Error fetching profiles:', profilesError);
        return [];
    }

    // Combine the data
    return habits.map(habit => {
        const profile = profiles.find(p => p.id === habit.user_id);
        return {
            userId: habit.user_id,
            username: profile?.username || 'Unknown',
            streak: habit.streak,
            totalCompletions: habit.total_completions,
            lastCompleted: habit.last_completed_date
        };
    });
}

// Self-healing: Check for pending shares that match existing habits and link them
export async function syncPendingShares(userId: string) {
    const supabase = getSupabaseClient();

    // 1. Get all pending shares where I am the recipient
    const { data: pendingShares } = await supabase
        .from('habit_shares')
        .select('*')
        .eq('recipient_id', userId)
        .eq('status', 'pending');

    if (!pendingShares || pendingShares.length === 0) return;

    // 2. Get all my habits
    const { data: myHabits } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', userId);

    if (!myHabits || myHabits.length === 0) return;

    // 3. Match and update
    for (const share of pendingShares) {
        // Find a matching habit (same title)
        // Ideally created after the share, but title match is strong enough for now
        const matchingHabit = myHabits.find(h => h.title === share.habit_title);

        if (matchingHabit) {
            console.log(`Auto-accepting share ${share.id} for habit ${matchingHabit.title}`);
            await acceptHabitShare(share.id, matchingHabit.id);
        }
    }
}
