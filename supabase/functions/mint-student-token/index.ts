import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { SignJWT } from "npm:jose@5";

const KIOSK_USER_ID = "0d9d44c0-0d39-454a-8ca0-3a8a693c75d4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const access_hash = body?.access_hash;

    if (!access_hash || typeof access_hash !== "string") {
      return new Response(
        JSON.stringify({ error: "access_hash required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: student, error: studentErr } = await supabase
      .from("students")
      .select("id, first_name, last_name, color, profile_picture_url, school_id")
      .eq("access_hash", access_hash)
      .eq("is_active", true)
      .maybeSingle();

    if (studentErr) throw studentErr;
    if (!student) {
      return new Response(
        JSON.stringify({ error: "not_found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { data: school, error: schoolErr } = await supabase
      .from("schools")
      .select("id, name, organization_type")
      .eq("id", student.school_id)
      .maybeSingle();

    if (schoolErr) throw schoolErr;
    if (!school) {
      return new Response(
        JSON.stringify({ error: "school_not_found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const jwtSecret = Deno.env.get("SUPABASE_JWT_SECRET");
    if (!jwtSecret) {
      return new Response(
        JSON.stringify({ error: "jwt_not_configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const secret = new TextEncoder().encode(jwtSecret);
    const now = Math.floor(Date.now() / 1000);

    const token = await new SignJWT({
      role: "authenticated",
      student_id: student.id,
      school_id: student.school_id,
    })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setSubject(KIOSK_USER_ID)
      .setAudience("authenticated")
      .setIssuedAt(now)
      .setExpirationTime(now + 12 * 60 * 60)
      .sign(secret);

    return new Response(
      JSON.stringify({
        token,
        student: {
          id: student.id,
          first_name: student.first_name,
          last_name: student.last_name,
          color: student.color,
          profile_picture_url: student.profile_picture_url,
        },
        school: {
          id: school.id,
          name: school.name,
          organization_type: school.organization_type ?? null,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
