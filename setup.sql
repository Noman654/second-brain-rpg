-- Second Brain RPG - Complete Community Setup Script
-- Run this entire script in your Supabase SQL Editor to set up the database.

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABLES

-- Profiles (Users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE,
  avatar_url TEXT,
  level INTEGER DEFAULT 1,
  current_xp INTEGER DEFAULT 0,
  xp_to_next_level INTEGER DEFAULT 100,
  strength INTEGER DEFAULT 1,
  intellect INTEGER DEFAULT 1,
  charisma INTEGER DEFAULT 1,
  wealth INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Areas (Realms)
CREATE TABLE areas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  associated_attribute TEXT NOT NULL,
  current_level INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects (Quests)
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  linked_area_id UUID REFERENCES areas(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  xp_reward INTEGER NOT NULL,
  deadline TIMESTAMPTZ,
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Milestones (Quest Sub-tasks)
CREATE TABLE milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  text TEXT NOT NULL,
  is_done BOOLEAN DEFAULT FALSE,
  position INTEGER DEFAULT 0
);

-- Habits (Daily/Weekly/Monthly)
CREATE TABLE habits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  linked_area_id UUID REFERENCES areas(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  target_minutes INTEGER,
  xp_reward INTEGER DEFAULT 25,
  
  -- Streak Data
  streak INTEGER DEFAULT 0,
  best_streak INTEGER DEFAULT 0,
  last_completed_date DATE,
  
  -- Frequency Config
  frequency_type TEXT DEFAULT 'daily' CHECK (frequency_type IN ('daily', 'weekly', 'monthly', 'custom')),
  frequency_count INTEGER DEFAULT 1 CHECK (frequency_count > 0),
  frequency_period TEXT DEFAULT 'day' CHECK (frequency_period IN ('day', 'week', 'month')),
  current_period_completions INTEGER DEFAULT 0 CHECK (current_period_completions >= 0),
  period_start_date DATE,

  -- Statistics
  total_completions INTEGER DEFAULT 0 CHECK (total_completions >= 0),
  total_missed INTEGER DEFAULT 0 CHECK (total_missed >= 0),
  created_date DATE DEFAULT CURRENT_DATE,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Habit Shares (Social / Allies)
CREATE TABLE habit_shares (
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

-- Resources (Lore/Notes)
CREATE TABLE resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  tags TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Archives (Log)
CREATE TABLE archives (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  original_id UUID,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  completed_date TIMESTAMPTZ DEFAULT NOW()
);

-- 3. INDEXES
CREATE INDEX idx_areas_user_id ON areas(user_id);
CREATE INDEX idx_projects_user_id ON projects(user_id);
CREATE INDEX idx_habits_user_id ON habits(user_id);
CREATE INDEX idx_resources_user_id ON resources(user_id);
CREATE INDEX idx_archives_user_id ON archives(user_id);
CREATE INDEX idx_milestones_project_id ON milestones(project_id);
CREATE INDEX idx_habits_period_start ON habits(period_start_date);
CREATE INDEX idx_habit_shares_sender ON habit_shares(sender_id);
CREATE INDEX idx_habit_shares_recipient ON habit_shares(recipient_id);

-- 4. ROW LEVEL SECURITY (RLS)

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE archives ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_shares ENABLE ROW LEVEL SECURITY;

-- Profiles: Publicly viewable (for leaderboard), editable only by owner
CREATE POLICY "Profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Areas
CREATE POLICY "Users can all own areas" ON areas FOR ALL USING (auth.uid() = user_id);

-- Projects
CREATE POLICY "Users can all own projects" ON projects FOR ALL USING (auth.uid() = user_id);

-- Milestones (via project ownership)
CREATE POLICY "Users can all own milestones" ON milestones FOR ALL USING (
  EXISTS (SELECT 1 FROM projects WHERE projects.id = milestones.project_id AND projects.user_id = auth.uid())
);

-- Habits: View own + shared habits (for Allies Tracker)
CREATE POLICY "Users can view own habits" ON habits FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view shared habits" ON habits FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM habit_shares 
    WHERE (sender_habit_id = habits.id OR recipient_habit_id = habits.id) 
    AND (sender_id = auth.uid() OR recipient_id = auth.uid())
  )
);
CREATE POLICY "Users can insert own habits" ON habits FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own habits" ON habits FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own habits" ON habits FOR DELETE USING (auth.uid() = user_id);

-- Resources
CREATE POLICY "Users can all own resources" ON resources FOR ALL USING (auth.uid() = user_id);

-- Archives
CREATE POLICY "Users can all own archives" ON archives FOR ALL USING (auth.uid() = user_id);

-- Habit Shares
CREATE POLICY "Users can view own habit shares" ON habit_shares
    FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = recipient_id);
CREATE POLICY "Users can create habit shares" ON habit_shares
    FOR INSERT WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Recipients can update share status" ON habit_shares
    FOR UPDATE USING (auth.uid() = recipient_id);
CREATE POLICY "Users can delete own shares" ON habit_shares
    FOR DELETE USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

-- 5. AUTOMATION (Triggers)

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  
  -- Create default Realms for new user
  INSERT INTO public.areas (user_id, title, associated_attribute) VALUES
    (NEW.id, 'Work & Career', 'wealth'),
    (NEW.id, 'Health & Fitness', 'strength'),
    (NEW.id, 'Learning', 'intellect'),
    (NEW.id, 'Social', 'charisma');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger the function
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Helper function for updates
UPDATE habits SET period_start_date = CURRENT_DATE WHERE period_start_date IS NULL;
UPDATE habits SET created_date = DATE(created_at) WHERE created_date IS NULL;
