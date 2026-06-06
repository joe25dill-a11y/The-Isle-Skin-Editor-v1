import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const MAX_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const NSFW_THRESHOLD = 0.6;
const UPLOADS_PER_HOUR = 10;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function generateSlug(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let slug = "";
  for (let i = 0; i < 8; i++) slug += chars[Math.floor(Math.random() * chars.length)];
  return slug;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

interface NsfwLabel {
  label: string;
  score: number;
}

async function scanNsfw(imageBytes: ArrayBuffer, contentType: string): Promise<{ nsfwScore: number; labels: NsfwLabel[] } | null> {
  const hfToken = Deno.env.get("HUGGINGFACE_TOKEN");
  if (!hfToken) {
    return null;
  }

  const res = await fetch(
    "https://api-inference.huggingface.co/models/Falconsai/nsfw_image_detection",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hfToken}`,
        "Content-Type": contentType,
      },
      body: imageBytes,
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    console.error("HF moderation error:", res.status, errText);
    throw new Error("MODERATION_FAILED");
  }

  const labels = (await res.json()) as NsfwLabel[];
  const nsfwEntry = labels.find((l) => l.label.toLowerCase() === "nsfw");
  const nsfwScore = nsfwEntry?.score ?? 0;
  return { nsfwScore, labels };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "Server misconfigured" }, 500);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return json({ error: "No image file provided" }, 400);
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return json({ error: "Only JPG, PNG, WEBP, or GIF images are accepted." }, 400);
    }
    if (file.size > MAX_SIZE) {
      return json({ error: "File is too large. Maximum size is 8 MB." }, 400);
    }

    const note = String(form.get("note") ?? "").slice(0, 200);
    const dinoName = String(form.get("dinoName") ?? "").slice(0, 64);
    const linkedSkinId = form.get("linkedSkinId") ? String(form.get("linkedSkinId")).slice(0, 32) : null;
    const skinCode = form.get("skinCode") ? String(form.get("skinCode")).slice(0, 8000) : null;
    const sessionId = String(form.get("sessionId") ?? "").slice(0, 128);

    const forwarded = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown";
    const clientIp = forwarded.split(",")[0]?.trim() || "unknown";
    const ipHash = await sha256Hex(clientIp);

    const { data: allowed, error: rateErr } = await admin.rpc("check_and_increment_rate_limit", {
      p_key: `upload:${ipHash}`,
      p_limit: UPLOADS_PER_HOUR,
      p_window_seconds: 3600,
    });

    if (rateErr) {
      console.error("Rate limit error:", rateErr);
      return json({ error: "Could not process upload" }, 500);
    }
    if (!allowed) {
      return json({ error: "Too many uploads — please try again in an hour." }, 429);
    }

    const imageBytes = await file.arrayBuffer();
    let nsfwScore = 0;

    try {
      const scan = await scanNsfw(imageBytes, file.type);
      if (scan) {
        nsfwScore = scan.nsfwScore;
      } else {
        console.warn("HUGGINGFACE_TOKEN not set — skipping NSFW scan, upload allowed");
      }
    } catch (err) {
      console.error("Moderation scan failed:", err);
      return json({ error: "Could not verify image safety — try again later." }, 503);
    }

    const id = generateSlug();
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const storagePath = `${id}.${ext}`;

    if (nsfwScore >= NSFW_THRESHOLD) {
      const { error: flagUploadErr } = await admin.storage
        .from("dino-photos-flagged")
        .upload(storagePath, imageBytes, { contentType: file.type, upsert: false });

      if (flagUploadErr) {
        console.error("Flagged upload error:", flagUploadErr);
        return json({ error: "Could not process upload" }, 500);
      }

      const { error: flagDbErr } = await admin.from("flagged_photos").insert({
        id,
        storage_path: storagePath,
        reason: "nsfw",
        nsfw_score: nsfwScore,
        ip_hash: ipHash,
        session_id: sessionId || null,
        note,
        dino_name: dinoName,
        original_filename: file.name.slice(0, 255),
        content_type: file.type,
      });

      if (flagDbErr) {
        console.error("Flagged DB error:", flagDbErr);
        await admin.storage.from("dino-photos-flagged").remove([storagePath]);
        return json({ error: "Could not process upload" }, 500);
      }

      console.warn(`Flagged NSFW upload id=${id} score=${nsfwScore.toFixed(3)} ip=${ipHash.slice(0, 12)}`);
      return json({
        error: "This image was blocked — only in-game dinosaur screenshots are allowed.",
        code: "CONTENT_BLOCKED",
      }, 422);
    }

    const { error: uploadErr } = await admin.storage
      .from("dino-photos")
      .upload(storagePath, imageBytes, { contentType: file.type, upsert: false });

    if (uploadErr) {
      console.error("Storage upload error:", uploadErr);
      return json({ error: uploadErr.message }, 500);
    }

    const { data: urlData } = admin.storage.from("dino-photos").getPublicUrl(storagePath);
    const photoUrl = urlData.publicUrl;

    const { data, error: dbErr } = await admin
      .from("dino_photos")
      .insert({
        id,
        photo_url: photoUrl,
        storage_path: storagePath,
        note,
        dino_name: dinoName,
        linked_skin_id: linkedSkinId,
        skin_code: skinCode,
      })
      .select()
      .single();

    if (dbErr) {
      console.error("DB insert error:", dbErr);
      await admin.storage.from("dino-photos").remove([storagePath]);
      return json({ error: dbErr.message }, 500);
    }

    return json({ photo: data });
  } catch (err) {
    console.error("Upload handler error:", err);
    return json({ error: "Upload failed" }, 500);
  }
});
