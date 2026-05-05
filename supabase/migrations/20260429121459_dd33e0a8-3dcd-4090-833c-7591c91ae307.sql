
-- Indexes for fast friend search
CREATE INDEX IF NOT EXISTS idx_users_username_lower ON public.users (lower(username));
CREATE INDEX IF NOT EXISTS idx_users_display_name_lower ON public.users (lower(display_name));
CREATE INDEX IF NOT EXISTS idx_users_id ON public.users (id);

-- Allow admins to DELETE registrations and payments (hard delete)
CREATE POLICY reg_admin_delete ON public.registrations
  FOR DELETE USING (public.is_admin(auth.uid()));

CREATE POLICY pay_admin_delete ON public.payments
  FOR DELETE USING (public.is_admin(auth.uid()));

-- Allow admin to DELETE matches and match_results too (cleanup)
CREATE POLICY match_admin_delete ON public.matches
  FOR DELETE USING (public.is_admin(auth.uid()));

CREATE POLICY mr_admin_delete ON public.match_results
  FOR DELETE USING (public.is_admin(auth.uid()));

-- RPC: advance match winner to next round (single elimination) + bump leaderboard
CREATE OR REPLACE FUNCTION public.advance_match(_match_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  m RECORD;
  next_round int;
  next_match_number int;
  slot text; -- 'a' or 'b'
  next_match RECORD;
  loser_team uuid;
  winner_member RECORD;
  loser_member RECORD;
BEGIN
  SELECT * INTO m FROM public.matches WHERE id = _match_id;
  IF m IS NULL OR m.winner_team_id IS NULL THEN RETURN; END IF;

  loser_team := CASE WHEN m.winner_team_id = m.team_a_id THEN m.team_b_id ELSE m.team_a_id END;

  -- Update leaderboard for winner team members (+10) and losers (+0 loss)
  FOR winner_member IN SELECT user_id FROM public.team_members WHERE team_id = m.winner_team_id LOOP
    INSERT INTO public.leaderboard (user_id, tournament_id, points, wins, losses, updated_at)
    VALUES (winner_member.user_id, m.tournament_id, 10, 1, 0, now())
    ON CONFLICT DO NOTHING;
    UPDATE public.leaderboard
      SET points = points + 10, wins = wins + 1, updated_at = now()
      WHERE user_id = winner_member.user_id AND tournament_id = m.tournament_id;
  END LOOP;

  IF loser_team IS NOT NULL THEN
    FOR loser_member IN SELECT user_id FROM public.team_members WHERE team_id = loser_team LOOP
      INSERT INTO public.leaderboard (user_id, tournament_id, points, wins, losses, updated_at)
      VALUES (loser_member.user_id, m.tournament_id, 0, 0, 1, now())
      ON CONFLICT DO NOTHING;
      UPDATE public.leaderboard
        SET losses = losses + 1, updated_at = now()
        WHERE user_id = loser_member.user_id AND tournament_id = m.tournament_id;
    END LOOP;
  END IF;

  -- Compute next round slot (single elimination)
  next_round := m.round + 1;
  next_match_number := ((m.match_number - 1) / 2) + 1;
  slot := CASE WHEN (m.match_number % 2) = 1 THEN 'a' ELSE 'b' END;

  SELECT * INTO next_match
  FROM public.matches
  WHERE tournament_id = m.tournament_id AND round = next_round AND match_number = next_match_number;

  IF next_match IS NULL THEN
    -- Create the next match if it doesn't exist
    IF slot = 'a' THEN
      INSERT INTO public.matches (tournament_id, round, match_number, team_a_id, status)
      VALUES (m.tournament_id, next_round, next_match_number, m.winner_team_id, 'scheduled');
    ELSE
      INSERT INTO public.matches (tournament_id, round, match_number, team_b_id, status)
      VALUES (m.tournament_id, next_round, next_match_number, m.winner_team_id, 'scheduled');
    END IF;
  ELSE
    IF slot = 'a' THEN
      UPDATE public.matches SET team_a_id = m.winner_team_id WHERE id = next_match.id;
    ELSE
      UPDATE public.matches SET team_b_id = m.winner_team_id WHERE id = next_match.id;
    END IF;
  END IF;

  -- Mark current match as completed
  UPDATE public.matches SET status = 'completed', updated_at = now() WHERE id = _match_id;
END;
$$;

-- Add unique constraint to leaderboard for upsert semantics (per user per tournament)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'leaderboard_user_tournament_unique'
  ) THEN
    -- Deduplicate first
    DELETE FROM public.leaderboard a USING public.leaderboard b
      WHERE a.ctid < b.ctid
        AND a.user_id = b.user_id
        AND COALESCE(a.tournament_id::text,'') = COALESCE(b.tournament_id::text,'');
    ALTER TABLE public.leaderboard
      ADD CONSTRAINT leaderboard_user_tournament_unique UNIQUE (user_id, tournament_id);
  END IF;
END $$;
