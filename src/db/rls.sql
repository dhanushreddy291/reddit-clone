-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- Users policies
DO $$ BEGIN
  DROP POLICY IF EXISTS "Users are viewable by everyone" ON public.users;
  CREATE POLICY "Users are viewable by everyone" ON public.users FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can insert themselves" ON public.users;
  CREATE POLICY "Users can insert themselves" ON public.users FOR INSERT WITH CHECK (auth.user_id() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
  CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.user_id() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Posts policies
DO $$ BEGIN
  DROP POLICY IF EXISTS "Posts are viewable by everyone" ON public.posts;
  CREATE POLICY "Posts are viewable by everyone" ON public.posts FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can insert their own posts" ON public.posts;
  CREATE POLICY "Users can insert their own posts" ON public.posts FOR INSERT WITH CHECK (auth.user_id() = author_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can update their own posts" ON public.posts;
  CREATE POLICY "Users can update their own posts" ON public.posts FOR UPDATE USING (auth.user_id() = author_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can delete their own posts" ON public.posts;
  CREATE POLICY "Users can delete their own posts" ON public.posts FOR DELETE USING (auth.user_id() = author_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Comments policies
DO $$ BEGIN
  DROP POLICY IF EXISTS "Comments are viewable by everyone" ON public.comments;
  CREATE POLICY "Comments are viewable by everyone" ON public.comments FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can insert their own comments" ON public.comments;
  CREATE POLICY "Users can insert their own comments" ON public.comments FOR INSERT WITH CHECK (auth.user_id() = author_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can update their own comments" ON public.comments;
  CREATE POLICY "Users can update their own comments" ON public.comments FOR UPDATE USING (auth.user_id() = author_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can delete their own comments" ON public.comments;
  CREATE POLICY "Users can delete their own comments" ON public.comments FOR DELETE USING (auth.user_id() = author_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Votes policies
DO $$ BEGIN
  DROP POLICY IF EXISTS "Votes are viewable by everyone" ON public.votes;
  CREATE POLICY "Votes are viewable by everyone" ON public.votes FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can insert their own votes" ON public.votes;
  CREATE POLICY "Users can insert their own votes" ON public.votes FOR INSERT WITH CHECK (auth.user_id() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can update their own votes" ON public.votes;
  CREATE POLICY "Users can update their own votes" ON public.votes FOR UPDATE USING (auth.user_id() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can delete their own votes" ON public.votes;
  CREATE POLICY "Users can delete their own votes" ON public.votes FOR DELETE USING (auth.user_id() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
