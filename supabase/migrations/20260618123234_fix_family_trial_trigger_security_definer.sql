
CREATE OR REPLACE FUNCTION public.tg_schools_create_family_trial()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_trial_days integer := 30;
  v_existing   integer;
BEGIN
  IF NEW.organization_type <> 'family' THEN RETURN NEW; END IF;

  SELECT COUNT(*) INTO v_existing
  FROM public.organization_licenses
  WHERE organization_id = NEW.id AND product_type = 'woordenschat';

  IF v_existing > 0 THEN RETURN NEW; END IF;

  INSERT INTO public.organization_licenses (
    organization_id, license_type, product_type, status,
    valid_from, valid_until, created_by_user_id, notes
  ) VALUES (
    NEW.id, 'trial', 'woordenschat', 'active',
    now(), now() + (v_trial_days || ' days')::interval,
    NEW.created_by,
    'Automatische 30-daagse proefperiode bij aanmaak gezin'
  );

  RETURN NEW;
END;
$$;
