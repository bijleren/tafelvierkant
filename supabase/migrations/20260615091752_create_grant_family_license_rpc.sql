
-- grant_family_license: the single write path for all family license rows.
-- SECURITY DEFINER so only service_role can call it.
-- Returns: outcome, license_id, valid_from, valid_until, covered_until.

CREATE OR REPLACE FUNCTION public.grant_family_license(
  p_school_id      uuid,
  p_tier           text,
  p_amount_cents   integer,
  p_user_id        uuid,
  p_external_ref   text    DEFAULT NULL,
  p_payment_method text    DEFAULT 'stripe',
  p_payment_intent text    DEFAULT NULL,
  p_period_days    integer DEFAULT 90
)
RETURNS TABLE (
  outcome       text,
  license_id    uuid,
  valid_from    timestamptz,
  valid_until   timestamptz,
  covered_until timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_license_id    uuid;
  v_valid_from    timestamptz;
  v_valid_until   timestamptz;
  v_covered_until timestamptz;
  v_queued_count  integer;
  v_existing_id   uuid;
BEGIN
  -- 1. Serialise concurrent grants for the same school
  PERFORM pg_advisory_xact_lock(
    hashtext('grant_family_license'),
    hashtext(p_school_id::text)
  );

  -- 2. Tier validation
  IF NOT EXISTS (
    SELECT 1 FROM family_pwyw_tiers WHERE tier = p_tier AND is_active = true
  ) THEN
    RETURN QUERY SELECT 'rejected_invalid_tier'::text, NULL::uuid,
                        NULL::timestamptz, NULL::timestamptz, NULL::timestamptz;
    RETURN;
  END IF;

  -- 3. Idempotency: if this external_ref was already processed, return duplicate
  IF p_external_ref IS NOT NULL THEN
    SELECT id INTO v_existing_id
    FROM organization_licenses
    WHERE external_ref = p_external_ref;

    IF FOUND THEN
      SELECT ol.valid_from, ol.valid_until
      INTO v_valid_from, v_valid_until
      FROM organization_licenses ol
      WHERE ol.id = v_existing_id;

      SELECT GREATEST(now(), MAX(ol2.valid_until))
      INTO v_covered_until
      FROM organization_licenses ol2
      WHERE ol2.organization_id = p_school_id
        AND ol2.product_type    = 'woordenschat'::product_type
        AND ol2.status          = 'active'::license_status;

      RETURN QUERY SELECT 'duplicate'::text, v_existing_id,
                          v_valid_from, v_valid_until, v_covered_until;
      RETURN;
    END IF;
  END IF;

  -- 4. Find the furthest coverage end for this school+product
  SELECT COALESCE(MAX(ol.valid_until), now())
  INTO v_covered_until
  FROM organization_licenses ol
  WHERE ol.organization_id = p_school_id
    AND ol.product_type    = 'woordenschat'::product_type
    AND ol.status          = 'active'::license_status;

  -- 5. Count future-dated (queued) blocks
  SELECT COUNT(*)
  INTO v_queued_count
  FROM organization_licenses ol
  WHERE ol.organization_id = p_school_id
    AND ol.product_type    = 'woordenschat'::product_type
    AND ol.status          = 'active'::license_status
    AND ol.valid_from      > now();

  -- One-prepaid rule: refuse if a future block already exists
  IF v_queued_count > 0 THEN
    RETURN QUERY SELECT 'rejected_already_queued'::text, NULL::uuid,
                        NULL::timestamptz, NULL::timestamptz, v_covered_until;
    RETURN;
  END IF;

  -- 6. Stacking: new block starts where current coverage ends (or now)
  v_valid_from  := GREATEST(now(), v_covered_until);
  v_valid_until := v_valid_from + (p_period_days || ' days')::interval;

  -- 7. Insert the license row
  INSERT INTO organization_licenses (
    organization_id,
    product_type,
    license_type,
    status,
    valid_from,
    valid_until,
    tier_chosen,
    amount_cents,
    external_ref,
    purchased_by_user_id,
    created_by_user_id,
    notes
  ) VALUES (
    p_school_id,
    'woordenschat'::product_type,
    'paid_pwyw_family'::license_type,
    'active'::license_status,
    v_valid_from,
    v_valid_until,
    p_tier,
    p_amount_cents,
    p_external_ref,
    p_user_id,
    p_user_id,
    'PWYW ' || p_tier || ' — ' || p_period_days || ' dagen (' || p_payment_method || ')'
  )
  RETURNING id INTO v_license_id;

  -- 8. Audit row
  INSERT INTO license_transactions (
    license_id,
    organization_id,
    transaction_type,
    product_type,
    payment_method,
    amount_eur,
    stripe_payment_intent_id,
    new_valid_until,
    created_by_user_id,
    notes
  ) VALUES (
    v_license_id,
    p_school_id,
    'created'::transaction_type,
    'woordenschat'::product_type,
    p_payment_method,
    (p_amount_cents::numeric / 100),
    p_payment_intent,
    v_valid_until,
    p_user_id,
    'grant_family_license — ' || p_tier
  );

  RETURN QUERY SELECT 'created'::text, v_license_id,
                      v_valid_from, v_valid_until, v_valid_until;
END;
$$;

-- Only service_role may call this — no direct user access
REVOKE ALL ON FUNCTION public.grant_family_license(uuid, text, integer, uuid, text, text, text, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.grant_family_license(uuid, text, integer, uuid, text, text, text, integer) FROM authenticated;
REVOKE ALL ON FUNCTION public.grant_family_license(uuid, text, integer, uuid, text, text, text, integer) FROM anon;
