import { getSupabaseClient } from '../supabase';
import type { Database } from '../database.types';

type Habit = Database['public']['Tables']['habits']['Row'];
type HabitInsert = Database['public']['Tables']['habits']['Insert'];

export async function getHabits(userId: string): Promise<Habit[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

    if (error) {
        console.error('Error fetching habits:', error);
        return [];
    }
    return data || [];
}

export async function createHabit(habit: HabitInsert): Promise<Habit | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
        .from('habits')
        .insert(habit)
        .select()
        .single();

    if (error) {
        console.error('Error creating habit:', error);
        return null;
    }
    return data;
}

export async function completeHabit(habitId: string): Promise<Habit | null> {
    const supabase = getSupabaseClient();

    // Get current habit
    const { data: habit, error: fetchError } = await supabase
        .from('habits')
        .select('*')
        .eq('id', habitId)
        .single();

    if (fetchError || !habit) {
        console.error('Error fetching habit:', fetchError);
        return null;
    }

    const today = new Date().toISOString().split('T')[0];

    // Check if we need to reset the period
    const needsReset = checkIfPeriodNeedsReset(habit);

    if (needsReset) {
        // Reset period completions and start new period
        const { data: resetHabit } = await supabase
            .from('habits')
            .update({
                current_period_completions: 0,
                period_start_date: today,
                // Reset streak if previous period goal wasn't met
                streak: habit.current_period_completions >= habit.frequency_count ? habit.streak : 0,
                total_missed: (habit.total_missed || 0) + (habit.current_period_completions < habit.frequency_count ? 1 : 0),
            })
            .eq('id', habitId)
            .select()
            .single();

        if (resetHabit) {
            habit.current_period_completions = 0;
            habit.period_start_date = today;
        }
    }

    // For daily habits, check if already completed today
    if (habit.frequency_type === 'daily' && habit.last_completed_date === today) {
        return habit;
    }

    // For weekly/monthly/custom, check if we've reached the limit for this period
    if (habit.frequency_type !== 'daily' && habit.current_period_completions >= habit.frequency_count) {
        return habit; // Already completed required times this period
    }

    // Increment completions
    const newCompletions = habit.current_period_completions + 1;
    const goalMet = newCompletions >= habit.frequency_count;

    // Calculate new streak
    let newStreak = habit.streak;
    if (habit.frequency_type === 'daily') {
        // Daily: increment streak if completed yesterday or this is first completion
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        if (habit.last_completed_date === yesterday || habit.streak === 0) {
            newStreak = habit.streak + 1;
        } else if (habit.last_completed_date !== today) {
            newStreak = 1; // Reset streak
        }
    } else {
        // Weekly/Monthly/Custom: increment streak only when goal is met
        if (goalMet) {
            newStreak = habit.streak + 1;
        }
    }

    const newBestStreak = Math.max(habit.best_streak, newStreak);
    const newTotalCompletions = (habit.total_completions || 0) + 1;

    const { data, error } = await supabase
        .from('habits')
        .update({
            current_period_completions: newCompletions,
            streak: newStreak,
            best_streak: newBestStreak,
            last_completed_date: today,
            period_start_date: habit.period_start_date || today,
            total_completions: newTotalCompletions,
        })
        .eq('id', habitId)
        .select()
        .single();

    if (error) {
        console.error('Error completing habit:', error);
        return null;
    }
    return data;
}

// Helper function to check if period needs reset
function checkIfPeriodNeedsReset(habit: Habit): boolean {
    if (!habit.period_start_date) return true;

    const today = new Date();
    const periodStart = new Date(habit.period_start_date);

    if (habit.frequency_type === 'daily') {
        return false; // Daily habits don't have periods
    } else if (habit.frequency_type === 'weekly' || (habit.frequency_type === 'custom' && habit.frequency_period === 'week')) {
        // Reset on Monday if we're past the week
        const daysSinceStart = Math.floor((today.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24));
        return daysSinceStart >= 7;
    } else if (habit.frequency_type === 'monthly' || (habit.frequency_type === 'custom' && habit.frequency_period === 'month')) {
        // Reset on 1st of month if we're in a new month
        return today.getMonth() !== periodStart.getMonth() || today.getFullYear() !== periodStart.getFullYear();
    }

    return false;
}

export async function deleteHabit(habitId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
        .from('habits')
        .delete()
        .eq('id', habitId);

    if (error) {
        console.error('Error deleting habit:', error);
        return false;
    }
    return true;
}

// Undo habit completion (decrement completions, adjust streak)
export async function undoHabit(habitId: string): Promise<Habit | null> {
    const supabase = getSupabaseClient();

    // Get current habit
    const { data: habit, error: fetchError } = await supabase
        .from('habits')
        .select('*')
        .eq('id', habitId)
        .single();

    if (fetchError || !habit) return null;

    const today = new Date().toISOString().split('T')[0];

    // Only undo if completed today
    if (habit.last_completed_date !== today) return null;

    // Decrement period completions
    const newCompletions = Math.max(0, habit.current_period_completions - 1);

    // For daily habits, revert streak
    let newStreak = habit.streak;
    let newLastCompleted = habit.last_completed_date;

    if (habit.frequency_type === 'daily') {
        newStreak = Math.max(0, habit.streak - 1);
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        newLastCompleted = newStreak > 0 ? yesterday : null;
    } else {
        // For weekly/monthly, only adjust streak if we're going below the goal
        const wasGoalMet = habit.current_period_completions >= habit.frequency_count;
        const isGoalMet = newCompletions >= habit.frequency_count;

        if (wasGoalMet && !isGoalMet) {
            newStreak = Math.max(0, habit.streak - 1);
        }

        // Keep last_completed_date if we still have completions this period
        if (newCompletions === 0) {
            newLastCompleted = null;
        }
    }

    const { data, error } = await supabase
        .from('habits')
        .update({
            current_period_completions: newCompletions,
            streak: newStreak,
            last_completed_date: newLastCompleted,
            total_completions: Math.max(0, (habit.total_completions || 0) - 1),
        })
        .eq('id', habitId)
        .select()
        .single();

    if (error) {
        console.error('Error undoing habit:', error);
        return null;
    }
    return data;
}

// Check and reset streaks for habits not completed yesterday
export async function checkStreaks(userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    // Reset streaks for habits not completed today or yesterday
    await supabase
        .from('habits')
        .update({ streak: 0 })
        .eq('user_id', userId)
        .neq('last_completed_date', today)
        .neq('last_completed_date', yesterday);
}

// Get habit progress text for display
export function getHabitProgress(habit: Habit): string {
    if (habit.frequency_type === 'daily') {
        return habit.last_completed_date === new Date().toISOString().split('T')[0]
            ? 'Completed today'
            : 'Not completed';
    }

    const current = habit.current_period_completions;
    const target = habit.frequency_count;

    if (habit.frequency_type === 'weekly' || (habit.frequency_type === 'custom' && habit.frequency_period === 'week')) {
        return `${current}/${target} this week`;
    } else if (habit.frequency_type === 'monthly' || (habit.frequency_type === 'custom' && habit.frequency_period === 'month')) {
        return `${current}/${target} this month`;
    } else if (habit.frequency_type === 'custom' && habit.frequency_period === 'day') {
        return `${current}/${target} today`;
    }

    return `${current}/${target}`;
}

// Get streak label based on frequency type
export function getStreakLabel(habit: Habit): string {
    if (habit.frequency_type === 'daily') {
        return habit.streak === 1 ? 'day streak' : 'day streak';
    } else if (habit.frequency_type === 'weekly' || (habit.frequency_type === 'custom' && habit.frequency_period === 'week')) {
        return habit.streak === 1 ? 'week streak' : 'week streak';
    } else if (habit.frequency_type === 'monthly' || (habit.frequency_type === 'custom' && habit.frequency_period === 'month')) {
        return habit.streak === 1 ? 'month streak' : 'month streak';
    }
    return 'streak';
}

// Calculate completion rate percentage
export function getCompletionRate(habit: Habit): number {
    if (!habit.created_date) return 0;

    const createdDate = new Date(habit.created_date);
    const today = new Date();
    const daysSinceCreation = Math.floor((today.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));

    if (daysSinceCreation === 0) return 100; // Just created

    let expectedCompletions = 0;
    if (habit.frequency_type === 'daily') {
        expectedCompletions = daysSinceCreation;
    } else if (habit.frequency_type === 'weekly' || (habit.frequency_type === 'custom' && habit.frequency_period === 'week')) {
        const weeksSinceCreation = Math.floor(daysSinceCreation / 7);
        expectedCompletions = weeksSinceCreation * habit.frequency_count;
    } else if (habit.frequency_type === 'monthly' || (habit.frequency_type === 'custom' && habit.frequency_period === 'month')) {
        const monthsSinceCreation = Math.floor(daysSinceCreation / 30);
        expectedCompletions = monthsSinceCreation * habit.frequency_count;
    }

    if (expectedCompletions === 0) return 100;

    const rate = Math.min(100, Math.round((habit.total_completions / expectedCompletions) * 100));
    return rate;
}

// Backfill a habit completion for the most recent missed period
export async function backfillHabitCompletion(habitId: string): Promise<Habit | null> {
    const supabase = getSupabaseClient();

    // Get current habit
    const { data: habit, error: fetchError } = await supabase
        .from('habits')
        .select('*')
        .eq('id', habitId)
        .single();

    if (fetchError || !habit) {
        console.error('Error fetching habit:', fetchError);
        return null;
    }

    const today = new Date().toISOString().split('T')[0];

    // Determine the backfill date based on frequency type
    let backfillDate: string;

    if (habit.frequency_type === 'daily') {
        // For daily habits, backfill yesterday
        const yesterday = new Date(Date.now() - 86400000);
        backfillDate = yesterday.toISOString().split('T')[0];

        // Don't allow backfilling if already completed yesterday or today
        if (habit.last_completed_date === today || habit.last_completed_date === backfillDate) {
            return habit;
        }
    } else if (habit.frequency_type === 'weekly' || (habit.frequency_type === 'custom' && habit.frequency_period === 'week')) {
        // For weekly habits, check if we're in a new week and the previous week wasn't completed
        const periodStart = habit.period_start_date ? new Date(habit.period_start_date) : new Date();
        const daysSinceStart = Math.floor((new Date().getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24));

        // If we're in a new week and didn't meet the goal last week
        if (daysSinceStart >= 7 && habit.current_period_completions < habit.frequency_count) {
            // Set backfill date to last day of previous week
            const lastWeek = new Date(Date.now() - (daysSinceStart * 86400000));
            backfillDate = lastWeek.toISOString().split('T')[0];
        } else {
            return habit; // Can't backfill if still in current week or already met goal
        }
    } else if (habit.frequency_type === 'monthly' || (habit.frequency_type === 'custom' && habit.frequency_period === 'month')) {
        // For monthly habits, check if we're in a new month and the previous month wasn't completed
        const periodStart = habit.period_start_date ? new Date(habit.period_start_date) : new Date();
        const currentDate = new Date();

        // If we're in a new month and didn't meet the goal last month
        if (currentDate.getMonth() !== periodStart.getMonth() || currentDate.getFullYear() !== periodStart.getFullYear()) {
            if (habit.current_period_completions < habit.frequency_count) {
                // Set backfill date to last day of previous month
                const lastMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
                backfillDate = lastMonth.toISOString().split('T')[0];
            } else {
                return habit; // Already met goal last month
            }
        } else {
            return habit; // Still in current month
        }
    } else {
        return habit; // Unsupported frequency type
    }

    // Calculate new streak
    let newStreak = habit.streak;
    if (habit.frequency_type === 'daily') {
        // For daily habits, restore the streak
        newStreak = habit.streak + 1;
    } else {
        // For weekly/monthly, increment streak since we're completing the previous period
        newStreak = habit.streak + 1;
    }

    const newBestStreak = Math.max(habit.best_streak, newStreak);
    const newTotalCompletions = (habit.total_completions || 0) + 1;

    // Update the habit
    const { data, error } = await supabase
        .from('habits')
        .update({
            streak: newStreak,
            best_streak: newBestStreak,
            last_completed_date: backfillDate,
            total_completions: newTotalCompletions,
            // For weekly/monthly, we need to increment the previous period's completions
            // But since we're in a new period, we just mark it as if the goal was met
        })
        .eq('id', habitId)
        .select()
        .single();

    if (error) {
        console.error('Error backfilling habit:', error);
        return null;
    }
    return data;
}

// Get a human-readable "last updated" string
export function getLastUpdatedText(habit: Habit): string {
    if (!habit.last_completed_date) return 'Never';

    const lastCompleted = new Date(habit.last_completed_date);
    const today = new Date();
    const yesterday = new Date(Date.now() - 86400000);

    const lastCompletedStr = lastCompleted.toISOString().split('T')[0];
    const todayStr = today.toISOString().split('T')[0];
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (lastCompletedStr === todayStr) {
        return 'Today';
    } else if (lastCompletedStr === yesterdayStr) {
        return 'Yesterday';
    } else {
        const daysDiff = Math.floor((today.getTime() - lastCompleted.getTime()) / (1000 * 60 * 60 * 24));
        if (daysDiff < 7) {
            return `${daysDiff} days ago`;
        } else if (daysDiff < 30) {
            const weeks = Math.floor(daysDiff / 7);
            return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
        } else {
            const months = Math.floor(daysDiff / 30);
            return `${months} ${months === 1 ? 'month' : 'months'} ago`;
        }
    }
}
