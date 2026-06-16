import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const STRIPE_API = "https://api.stripe.com/v1";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    // ── Auth: read sub/email from the JWT Supabase Gateway already verified ──
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return json({ error: "missing_auth" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const stripeKey   = Deno.env.get("STRIPE_SECRET_KEY")!;
    const siteUrl     = Deno.env.get("SITE_URL")!;

    // Use the user's token to get their identity
    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) return json({ error: "unauthenticated" }, 401);

    const userId    = user.id;
    const userEmail = user.email ?? "";

    // ── Body ──────────────────────────────────────────────────────────────────
    const body        = await req.json();
    const tier        = body?.tier as string | undefined;
    const schoolId    = body?.school_id as string | undefined;
    // Optional: callers can supply their own redirect URLs
    const successUrl  = (body?.success_url as string | undefined) ?? `${siteUrl}/renew_success.php?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl   = (body?.cancel_url  as string | undefined) ?? `${siteUrl}/renew.php?canceled=1`;

    if (!tier || !schoolId) return json({ error: "tier and school_id required" }, 400);

    // ── Admin client for privileged reads ─────────────────────────────────────
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // ── 1. Verify membership ──────────────────────────────────────────────────
    const { data: membership } = await admin
      .from("user_schools")
      .select("role")
      .eq("user_id", userId)
      .eq("school_id", schoolId)
      .eq("status", "approved")
      .eq("is_active", true)
      .maybeSingle();

    if (!membership) return json({ error: "not_a_member" }, 403);

    // ── 2. Resolve amount from DB — never trust client-sent amount ────────────
    const { data: tierRow } = await admin
      .from("family_pwyw_tiers")
      .select("amount_cents, label")
      .eq("tier", tier)
      .eq("is_active", true)
      .maybeSingle();

    if (!tierRow) return json({ error: "invalid_tier" }, 400);
    const amountCents: number = tierRow.amount_cents;

    // ── 3. Pre-check: refuse if a prepaid future period already exists ─────────
    const { data: purchaseState } = await admin.rpc("family_purchase_state", {
      p_school_id: schoolId,
      p_product:   "oefentijd",
    });

    const state = Array.isArray(purchaseState) ? purchaseState[0] : purchaseState;
    if (state?.can_purchase === false) {
      return json({ status: "already_queued", covered_until: state.covered_until });
    }

    // ── 4a. Solidair (€0): grant directly, no Stripe call ────────────────────
    if (amountCents === 0) {
      const today     = new Date().toISOString().slice(0, 10);
      const externalRef = `solidair:${schoolId}:${today}`;

      const { data: grantRows, error: grantErr } = await admin.rpc("grant_family_license", {
        p_school_id:      schoolId,
        p_tier:           tier,
        p_amount_cents:   0,
        p_user_id:        userId,
        p_external_ref:   externalRef,
        p_payment_method: "solidair",
        p_payment_intent: null,
        p_period_days:    90,
      });

      if (grantErr) throw grantErr;
      const grant = Array.isArray(grantRows) ? grantRows[0] : grantRows;
      return json({ status: "granted", outcome: grant?.outcome, valid_until: grant?.valid_until });
    }

    // ── 4b. Paid tier: create a Stripe Checkout Session ───────────────────────
    const coveredUntil = state?.covered_until ?? new Date().toISOString();
    const idempotencyKey = `co_v3:${schoolId}:${tier}:${coveredUntil}`;

    const stripeParams = new URLSearchParams({
      mode:                               "payment",
      customer_email:                     userEmail,
      client_reference_id:                schoolId,
      locale:                             "nl",
      success_url:                        successUrl,
      cancel_url:                         cancelUrl,
      "line_items[0][quantity]":          "1",
      "line_items[0][price_data][currency]":                "eur",
      "line_items[0][price_data][unit_amount]":             String(amountCents),
      "line_items[0][price_data][product_data][name]":      `Bijleren – ${tierRow.label} (90 dagen)`,
      "line_items[0][price_data][product_data][description]": "90 dagen volledige toegang voor uw gezin of organisatie (incl. 21% btw)",
      "metadata[school_id]":              schoolId,
      "metadata[user_id]":                userId,
      "metadata[tier]":                   tier,
      "metadata[amount_cents]":           String(amountCents),
      "metadata[period_days]":            "90",
      "payment_intent_data[metadata][school_id]": schoolId,
      "payment_intent_data[metadata][tier]":      tier,
    });
    stripeParams.append("payment_method_types[]", "card");
    stripeParams.append("payment_method_types[]", "bancontact");

    const stripeRes = await fetch(`${STRIPE_API}/checkout/sessions`, {
      method:  "POST",
      headers: {
        "Authorization":  `Bearer ${stripeKey}`,
        "Content-Type":   "application/x-www-form-urlencoded",
        "Idempotency-Key": idempotencyKey,
      },
      body: stripeParams.toString(),
    });

    if (!stripeRes.ok) {
      const err = await stripeRes.json();
      console.error("Stripe error:", err);
      return json({ error: "stripe_error", detail: err?.error?.message }, 502);
    }

    const session = await stripeRes.json();
    return json({ status: "checkout", url: session.url });

  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    console.error("create-checkout error:", message);
    return json({ error: message }, 500);
  }
});

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
