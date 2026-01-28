-- Create Pipelines Table
CREATE TABLE pipelines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  user_id UUID REFERENCES auth.users(id)
);

-- Create Pipeline Stages Table
CREATE TABLE pipeline_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id UUID REFERENCES pipelines(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  position INTEGER NOT NULL,
  color TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Leads Capture Forms Table
CREATE TABLE forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  pipeline_id UUID REFERENCES pipelines(id),
  default_stage_id UUID REFERENCES pipeline_stages(id),
  fields JSONB DEFAULT '[]', -- Array of field definitions { name, label, type, required }
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add Columns to Leads Table
ALTER TABLE leads ADD COLUMN IF NOT EXISTS pipeline_id UUID REFERENCES pipelines(id);
ALTER TABLE leads ADD COLUMN IF NOT EXISTS stage_id UUID REFERENCES pipeline_stages(id);
ALTER TABLE leads ADD COLUMN IF NOT EXISTS form_id UUID REFERENCES forms(id);
ALTER TABLE leads ALTER COLUMN status DROP NOT NULL; -- Make status optional as we move to stage_id

-- Initial Seed Data (Optional: to migrate existing hardcoded statuses to a default pipeline)
-- DO THIS MANUALLY IF NEEDED
