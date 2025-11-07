-- Content opportunities (derived from insights)
CREATE TABLE IF NOT EXISTS public.content_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Opportunity details
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  opportunity_type TEXT NOT NULL CHECK (opportunity_type IN (
    'missing_content',      -- No content for high-value query
    'outdated_content',     -- Existing content needs refresh
    'low_visibility',       -- Content exists but not visible to AI
    'competitor_advantage', -- Competitor outranking us
    'content_gap',          -- Missing topic coverage
    'optimization'          -- Content exists but needs optimization
  )),

  -- Source data
  source_type TEXT NOT NULL, -- 'query', 'competitive_benchmark', 'citation_analysis'
  source_id UUID,
  related_query_text TEXT,

  -- Competitive context
  our_ranking INTEGER,        -- Our current position (null if not mentioned)
  competitor_rankings JSONB DEFAULT '{}'::JSONB,  -- {competitor: ranking}
  target_ranking INTEGER,     -- Desired ranking

  -- Recommended actions
  recommended_actions TEXT[] DEFAULT '{}',
  keywords_to_target TEXT[] DEFAULT '{}',
  content_type_suggestions TEXT[] DEFAULT '{}', -- 'blog_post', 'doc', 'guide', etc.

  -- Priority
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  estimated_impact TEXT CHECK (estimated_impact IN ('low', 'medium', 'high')),
  estimated_effort TEXT CHECK (estimated_effort IN ('low', 'medium', 'high')),

  -- Workflow
  status TEXT DEFAULT 'open' CHECK (status IN (
    'open',           -- Newly identified
    'in_progress',    -- Work in progress
    'completed',      -- Opportunity addressed
    'dismissed'       -- Marked as not relevant
  )),
  assigned_to UUID REFERENCES auth.users(id),
  due_date DATE,

  -- Tracking
  content_brief_id UUID, -- Foreign key added separately if content_briefs table exists
  created_content_url TEXT,
  completion_notes TEXT,
  completed_at TIMESTAMP WITH TIME ZONE,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content tasks (action items for opportunities)
CREATE TABLE IF NOT EXISTS public.content_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL REFERENCES public.content_opportunities(id) ON DELETE CASCADE,

  -- Task details
  title TEXT NOT NULL,
  description TEXT,
  task_type TEXT NOT NULL CHECK (task_type IN (
    'research',
    'write_content',
    'optimize_content',
    'create_schema',
    'add_citations',
    'publish',
    'promote'
  )),

  -- Assignment
  assigned_to UUID REFERENCES auth.users(id),
  status TEXT DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed', 'blocked')),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),

  -- Tracking
  due_date DATE,
  completed_at TIMESTAMP WITH TIME ZONE,
  completed_by UUID REFERENCES auth.users(id),

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS policies
ALTER TABLE public.content_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own org opportunities" ON public.content_opportunities;
CREATE POLICY "Users can view own org opportunities"
  ON public.content_opportunities
  FOR SELECT
  USING (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can create opportunities" ON public.content_opportunities;
CREATE POLICY "Users can create opportunities"
  ON public.content_opportunities
  FOR INSERT
  WITH CHECK (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND auth.uid() = created_by
  );

DROP POLICY IF EXISTS "Users can update own org opportunities" ON public.content_opportunities;
CREATE POLICY "Users can update own org opportunities"
  ON public.content_opportunities
  FOR UPDATE
  USING (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can delete own org opportunities" ON public.content_opportunities;
CREATE POLICY "Users can delete own org opportunities"
  ON public.content_opportunities
  FOR DELETE
  USING (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can view own org tasks" ON public.content_tasks;
CREATE POLICY "Users can view own org tasks"
  ON public.content_tasks
  FOR SELECT
  USING (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can create tasks" ON public.content_tasks;
CREATE POLICY "Users can create tasks"
  ON public.content_tasks
  FOR INSERT
  WITH CHECK (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can update own org tasks" ON public.content_tasks;
CREATE POLICY "Users can update own org tasks"
  ON public.content_tasks
  FOR UPDATE
  USING (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can delete own org tasks" ON public.content_tasks;
CREATE POLICY "Users can delete own org tasks"
  ON public.content_tasks
  FOR DELETE
  USING (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_opportunities_org ON public.content_opportunities(organization_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_status ON public.content_opportunities(status);
CREATE INDEX IF NOT EXISTS idx_opportunities_priority ON public.content_opportunities(priority);
CREATE INDEX IF NOT EXISTS idx_opportunities_assigned ON public.content_opportunities(assigned_to);
CREATE INDEX IF NOT EXISTS idx_opportunities_type ON public.content_opportunities(opportunity_type);
CREATE INDEX IF NOT EXISTS idx_tasks_opportunity ON public.content_tasks(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON public.content_tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.content_tasks(status);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_content_opportunities_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_content_tasks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_content_opportunities_updated_at ON public.content_opportunities;
CREATE TRIGGER update_content_opportunities_updated_at
  BEFORE UPDATE ON public.content_opportunities
  FOR EACH ROW
  EXECUTE FUNCTION update_content_opportunities_updated_at();

DROP TRIGGER IF EXISTS update_content_tasks_updated_at ON public.content_tasks;
CREATE TRIGGER update_content_tasks_updated_at
  BEFORE UPDATE ON public.content_tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_content_tasks_updated_at();

-- Add foreign key to content_briefs if the table exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'content_briefs') THEN
    -- Add foreign key constraint if content_briefs table exists
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_schema = 'public' 
      AND constraint_name = 'content_opportunities_content_brief_id_fkey'
    ) THEN
      ALTER TABLE public.content_opportunities
      ADD CONSTRAINT content_opportunities_content_brief_id_fkey
      FOREIGN KEY (content_brief_id) REFERENCES public.content_briefs(id) ON DELETE SET NULL;
    END IF;
  END IF;
END $$;

