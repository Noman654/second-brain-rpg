-- Migration: Add habit statistics tracking
-- Created: 2025-12-21
-- Description: Adds statistics fields to habits table for tracking total completions and missed periods

-- Add new columns for statistics
ALTER TABLE habits
ADD COLUMN IF NOT EXISTS total_completions INTEGER DEFAULT 0 CHECK (total_completions >= 0),
ADD COLUMN IF NOT EXISTS total_missed INTEGER DEFAULT 0 CHECK (total_missed >= 0),
ADD COLUMN IF NOT EXISTS created_date DATE DEFAULT CURRENT_DATE;

-- Update created_date for existing habits based on created_at timestamp
UPDATE habits 
SET created_date = DATE(created_at)
WHERE created_date IS NULL;

-- Add comment for documentation
COMMENT ON COLUMN habits.total_completions IS 'Total number of times this habit has been completed';
COMMENT ON COLUMN habits.total_missed IS 'Total number of periods where the habit goal was not met';
COMMENT ON COLUMN habits.created_date IS 'Date when the habit was created (for calculating completion rate)';
