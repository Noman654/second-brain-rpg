-- Allow users to view habits that are shared with them
-- This is necessary to see the friend's streak and completion count

CREATE POLICY "Users can view shared habits" ON habits
FOR SELECT
USING (
  -- User matches the habit owner (standard rule)
  auth.uid() = user_id 
  OR 
  -- OR the habit is part of a share where the user is involved
  EXISTS (
    SELECT 1 FROM habit_shares 
    WHERE (sender_habit_id = habits.id OR recipient_habit_id = habits.id) 
    AND (sender_id = auth.uid() OR recipient_id = auth.uid())
  )
);
