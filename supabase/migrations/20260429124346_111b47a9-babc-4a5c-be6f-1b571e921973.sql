-- Capacity enforcement: prevent insert of registrations when tournament is full (confirmed teams >= max_teams)
CREATE OR REPLACE FUNCTION public.enforce_tournament_capacity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  max_t int;
  current_count int;
BEGIN
  SELECT max_teams INTO max_t FROM public.tournaments WHERE id = NEW.tournament_id;
  IF max_t IS NULL THEN RETURN NEW; END IF;
  SELECT count(*) INTO current_count
    FROM public.registrations
    WHERE tournament_id = NEW.tournament_id
      AND status IN ('confirmed','pending');
  IF current_count >= max_t THEN
    RAISE EXCEPTION 'Tournament is full (max % teams)', max_t USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_capacity ON public.registrations;
CREATE TRIGGER trg_enforce_capacity
BEFORE INSERT ON public.registrations
FOR EACH ROW EXECUTE FUNCTION public.enforce_tournament_capacity();