-- Productivity Agenda Database Schema

-- 1. Tags
CREATE TABLE public.agenda_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE(user_id, name)
);

ALTER TABLE public.agenda_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own tags" ON public.agenda_tags
    FOR ALL USING (auth.uid() = user_id);

-- 2. Events
CREATE TABLE public.agenda_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    tag_id UUID REFERENCES public.agenda_tags(id) ON DELETE SET NULL,
    color TEXT,
    reminder_minutes INTEGER,
    completed BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

ALTER TABLE public.agenda_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own events" ON public.agenda_events
    FOR ALL USING (auth.uid() = user_id);

-- 3. Goals
CREATE TABLE public.agenda_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    deadline DATE,
    tag_id UUID REFERENCES public.agenda_tags(id) ON DELETE SET NULL,
    completed BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

ALTER TABLE public.agenda_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own goals" ON public.agenda_goals
    FOR ALL USING (auth.uid() = user_id);

-- 4. Daily Focus
CREATE TABLE public.agenda_focus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    focus_date DATE DEFAULT CURRENT_DATE NOT NULL,
    title TEXT NOT NULL,
    completed BOOLEAN DEFAULT false NOT NULL,
    priority INTEGER CHECK (priority BETWEEN 1 AND 3),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE(user_id, focus_date, priority)
);

ALTER TABLE public.agenda_focus ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own daily focus" ON public.agenda_focus
    FOR ALL USING (auth.uid() = user_id);

-- 5. Finances
CREATE TABLE public.agenda_finances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    source TEXT,
    observation TEXT,
    entry_date DATE DEFAULT CURRENT_DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

ALTER TABLE public.agenda_finances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own finances" ON public.agenda_finances
    FOR ALL USING (auth.uid() = user_id);

-- 6. Tithing Settings
CREATE TABLE public.agenda_settings (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    personal_tithing_percent NUMERIC(5,2) DEFAULT 10.00 NOT NULL,
    church_tithing_percent NUMERIC(5,2) DEFAULT 10.00 NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

ALTER TABLE public.agenda_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own agenda settings" ON public.agenda_settings
    FOR ALL USING (auth.uid() = user_id);

-- Function to seed default tags for new users (could be triggered on user signup or manual first load)
CREATE OR REPLACE FUNCTION public.seed_default_agenda_tags(target_user_id UUID)
RETURNS VOID AS $$
BEGIN
    INSERT INTO public.agenda_tags (user_id, name, color)
    VALUES 
        (target_user_id, 'Trabalho', '#EF4444'),
        (target_user_id, 'Estudo', '#3B82F6'),
        (target_user_id, 'Lazer', '#10B981'),
        (target_user_id, 'Descanso', '#6366F1'),
        (target_user_id, 'Sono', '#8B5CF6'),
        (target_user_id, 'Igreja', '#F59E0B'),
        (target_user_id, 'Saúde', '#EC4899'),
        (target_user_id, 'Vendas', '#F97316')
    ON CONFLICT (user_id, name) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
