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

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    // 1. Get old posts with images
    const { data: oldPosts, error: fetchErr } = await supabase
      .from("community_posts")
      .select("id, image_url")
      .lt("created_at", sevenDaysAgo);

    if (fetchErr) throw fetchErr;
    if (!oldPosts || oldPosts.length === 0) {
      return new Response(JSON.stringify({ message: "Nenhum post antigo encontrado", deleted: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const postIds = oldPosts.map((p) => p.id);

    // 2. Delete related data (likes, comments, saves)
    await supabase.from("post_likes").delete().in("post_id", postIds);
    await supabase.from("post_comments").delete().in("post_id", postIds);
    await supabase.from("saved_posts").delete().in("post_id", postIds);

    // 3. Delete images from storage
    const imagePaths: string[] = [];
    for (const post of oldPosts) {
      if (post.image_url) {
        // Extract path from public URL: .../object/public/meal-photos/USER_ID/post-123.jpg
        const match = post.image_url.match(/\/meal-photos\/(.+)$/);
        if (match) imagePaths.push(match[1]);
      }
    }

    if (imagePaths.length > 0) {
      const { error: storageErr } = await supabase.storage.from("meal-photos").remove(imagePaths);
      if (storageErr) console.error("Storage cleanup error:", storageErr);
    }

    // 4. Delete the posts
    const { error: deleteErr } = await supabase
      .from("community_posts")
      .delete()
      .in("id", postIds);

    if (deleteErr) throw deleteErr;

    const result = { deleted: postIds.length, images_removed: imagePaths.length };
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
