-- Migration: Add shared habits tracking
-- Created: 2025-12-21
-- Description: Creates habit_shares table to track which habits were shared with friends and link them

-- Create habit_shares table
CREATE TABLE IF NOT EXISTS habit_shares (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_id UUID REFERENCES auth.users NOT NULL,
    recipient_id UUID REFERENCES auth.users NOT NULL,
    sender_habit_id UUID REFERENCES habits(id) ON DELETE CASCADE NOT NULL,
    recipient_habit_id UUID REFERENCES habits(id) ON DELETE SET NULL,
    habit_title TEXT NOT NULL,
    shared_at TIMESTAMPTZ DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
    UNIQUE(sender_id, recipient_id, sender_habit_id)
);

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_habit_shares_sender ON habit_shares(sender_id);
CREATE INDEX IF NOT EXISTS idx_habit_shares_recipient ON habit_shares(recipient_id);
CREATE INDEX IF NOT EXISTS idx_habit_shares_sender_habit ON habit_shares(sender_habit_id);
CREATE INDEX IF NOT EXISTS idx_habit_shares_recipient_habit ON habit_shares(recipient_habit_id);

-- Enable RLS
ALTER TABLE habit_shares ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can view shares they sent or received
CREATE POLICY "Users can view own habit shares" ON habit_shares
    FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

-- Users can create shares (send challenges)
CREATE POLICY "Users can create habit shares" ON habit_shares
    FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- Recipients can update status (accept/decline)
CREATE POLICY "Recipients can update share status" ON habit_shares
    FOR UPDATE USING (auth.uid() = recipient_id);

-- Users can delete their own shares
CREATE POLICY "Users can delete own shares" ON habit_shares
    FOR DELETE USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

-- Add comments for documentation
COMMENT ON TABLE habit_shares IS 'Tracks habits shared between friends and their linked habits';
COMMENT ON COLUMN habit_shares.sender_habit_id IS 'The original habit that was shared';
COMMENT ON COLUMN habit_shares.recipient_habit_id IS 'The habit created by recipient when they accepted';
COMMENT ON COLUMN habit_shares.status IS 'Status of the share: pending, accepted, or declined';
