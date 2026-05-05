
CREATE OR REPLACE FUNCTION public.generate_matches(_tournament_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  team_ids uuid[];
  t_start timestamptz;
  i int := 1;
  match_no int := 1;
  team_a uuid;
  team_b uuid;
  inserted_count int := 0;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Only admins can generate matches';
  END IF;

  -- Prevent duplicate generation
  IF EXISTS (SELECT 1 FROM public.matches WHERE tournament_id = _tournament_id) THEN
    RAISE EXCEPTION 'Matches already exist for this tournament. Delete them first to regenerate.';
  END IF;

  SELECT start_date INTO t_start FROM public.tournaments WHERE id = _tournament_id;

  -- Collect approved teams (via confirmed registration)
  SELECT array_agg(r.team_id ORDER BY random())
  INTO team_ids
  FROM public.registrations r
  WHERE r.tournament_id = _tournament_id AND r.status = 'confirmed';

  IF team_ids IS NULL OR array_length(team_ids, 1) < 2 THEN
    RAISE EXCEPTION 'Need at least 2 approved teams to generate matches';
  END IF;

  WHILE i <= array_length(team_ids, 1) LOOP
    team_a := team_ids[i];
    team_b := CASE WHEN i + 1 <= array_length(team_ids, 1) THEN team_ids[i+1] ELSE NULL END;

    IF team_b IS NULL THEN
      -- Bye: team_a auto-wins, advance to next round
      INSERT INTO public.matches (tournament_id, round, match_number, team_a_id, team_b_id, winner_team_id, status, scheduled_at)
      VALUES (_tournament_id, 1, match_no, team_a, NULL, team_a, 'completed', t_start);
    ELSE
      INSERT INTO public.matches (tournament_id, round, match_number, team_a_id, team_b_id, status, scheduled_at)
      VALUES (_tournament_id, 1, match_no, team_a, team_b, 'scheduled', t_start);
    END IF;

    inserted_count := inserted_count + 1;
    match_no := match_no + 1;
    i := i + 2;
  END LOOP;

  RETURN inserted_count;
END;
$$;
