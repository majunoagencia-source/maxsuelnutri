import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { emails, redirectUrl } = await req.json();
    
    // Auth: check apikey header or Authorization for service role key
    const apiKey = req.headers.get("apikey") ?? "";
    const authHeader = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    
    let isAuthorized = false;
    
    if (apiKey === serviceRoleKey || authHeader === serviceRoleKey) {
      isAuthorized = true;
    } else {
      // Check if it's a valid admin user token
      const client = createClient(Deno.env.get("SUPABASE_URL")!, anonKey);
      const { data: { user } } = await client.auth.getUser(authHeader);
      if (user) {
        const { data: roleData } = await client
          .from("user_roles")
          .select("id")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .maybeSingle();
        if (roleData) isAuthorized = true;
      }
    }
    
    if (!isAuthorized) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const results = [];
    for (const email of emails) {
      const { data, error } = await adminClient.auth.admin.inviteUserByEmail(email, {
        redirectTo: redirectUrl || "https://maxsuelnutri.lovable.app/reset-password",
      });
      results.push({ email, success: !error, error: error?.message || null });
    }

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
