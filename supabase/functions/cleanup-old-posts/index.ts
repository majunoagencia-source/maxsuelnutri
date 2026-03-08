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
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Read retention days from app_settings
    const { data: setting } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "cleanup_retention_days")
      .single();

    const retentionDays = parseInt(setting?.value || "0", 10);

    // If 0 or invalid, cleanup is disabled
    if (!retentionDays || retentionDays <= 0) {
      return new Response(JSON.stringify({ message: "Limpeza automática desativada", retention_days: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();

    // 1. Get old posts with images
    const { data: oldPosts, error: fetchErr } = await supabase
      .from("community_posts")
      .select("id, image_url")
      .lt("created_at", cutoffDate);

    if (fetchErr) throw fetchErr;
    if (!oldPosts || oldPosts.length === 0) {
      return new Response(JSON.stringify({ message: "Nenhum post antigo encontrado", deleted: 0, retention_days: retentionDays }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const postIds = oldPosts.map((p) => p.id);

    // 2. Delete related data
    await supabase.from("post_likes").delete().in("post_id", postIds);
    await supabase.from("post_comments").delete().in("post_id", postIds);
    await supabase.from("saved_posts").delete().in("post_id", postIds);

    // 3. Delete images from storage
    const imagePaths: string[] = [];
    for (const post of oldPosts) {
      if (post.image_url) {
        const match = post.image_url.match(/\/meal-photos\/(.+)$/);
        if (match) imagePaths.push(match[1]);
      }
    }

    if (imagePaths.length > 0) {
      await supabase.storage.from("meal-photos").remove(imagePaths);
    }

    // 4. Delete the posts
    const { error: deleteErr } = await supabase
      .from("community_posts")
      .delete()
      .in("id", postIds);

    if (deleteErr) throw deleteErr;

    const result = { deleted: postIds.length, images_removed: imagePaths.length, retention_days: retentionDays };
    console.log("Cleanup completed:", result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Cleanup error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
