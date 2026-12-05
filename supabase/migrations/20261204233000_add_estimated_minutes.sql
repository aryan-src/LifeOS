-- Add optional nullable effort estimate column to tasks and assignments.
-- Safe additive migration: existing rows default to NULL and existing RLS policies remain unchanged.

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS estimated_minutes integer NULL
  CHECK (estimated_minutes IS NULL OR (estimated_minutes > 0 AND estimated_minutes <= 1440));

ALTER TABLE public.assignments
  ADD COLUMN IF NOT EXISTS estimated_minutes integer NULL
  CHECK (estimated_minutes IS NULL OR (estimated_minutes > 0 AND estimated_minutes <= 2880));
