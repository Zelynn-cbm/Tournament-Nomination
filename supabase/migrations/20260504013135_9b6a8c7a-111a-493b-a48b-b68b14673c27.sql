-- Add new statuses to match_status enum
ALTER TYPE match_status ADD VALUE IF NOT EXISTS 'waiting';
ALTER TYPE match_status ADD VALUE IF NOT EXISTS 'pending_verification';
ALTER TYPE match_status ADD VALUE IF NOT EXISTS 'finished';

-- Add best_of column to matches
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS best_of integer NOT NULL DEFAULT 1;

-- Add score + proof_image to match_results (keep existing columns for backward compat)
ALTER TABLE public.match_results ADD COLUMN IF NOT EXISTS score integer;
ALTER TABLE public.match_results ADD COLUMN IF NOT EXISTS proof_image text;
ALTER TABLE public.match_results ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false;