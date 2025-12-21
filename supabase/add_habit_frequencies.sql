-- Migration: Add customizable habit frequencies
-- Created: 2025-12-21
-- Description: Adds frequency configuration fields to habits table

-- Add new columns for frequency tracking
ALTER TABLE habits
ADD COLUMN IF NOT EXISTS frequency_type TEXT DEFAULT 'daily' CHECK (frequency_type IN ('daily', 'weekly', 'monthly', 'custom')),
ADD COLUMN IF NOT EXISTS frequency_count INTEGER DEFAULT 1 CHECK (frequency_count > 0),
ADD COLUMN IF NOT EXISTS frequency_period TEXT DEFAULT 'day' CHECK (frequency_period IN ('day', 'week', 'month')),
ADD COLUMN IF NOT EXISTS current_period_completions INTEGER DEFAULT 0 CHECK (current_period_completions >= 0),
ADD COLUMN IF NOT EXISTS period_start_date DATE;

-- Set period_start_date for existing habits to today
UPDATE habits 
SET period_start_date = CURRENT_DATE
WHERE period_start_date IS NULL;

-- Create index for efficient period-based queries
CREATE INDEX IF NOT EXISTS idx_habits_period_start ON habits(period_start_date);
CREATE INDEX IF NOT EXISTS idx_habits_frequency_type ON habits(frequency_type);

-- Add comment for documentation
COMMENT ON COLUMN habits.frequency_type IS 'Type of frequency: daily, weekly, monthly, or custom';
COMMENT ON COLUMN habits.frequency_count IS 'Number of times to complete per period (e.g., 3 for "3 times per week")';
COMMENT ON COLUMN habits.frequency_period IS 'Period unit: day, week, or month';
COMMENT ON COLUMN habits.current_period_completions IS 'Number of completions in current period';
COMMENT ON COLUMN habits.period_start_date IS 'Start date of current tracking period';
