import type { SupabaseClient } from "@supabase/supabase-js";

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
]);

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60) || "upload";
}

/**
 * Uploads a single room photo to `room-photos` bucket (`{user_id}/{timestamp}-{filename}`)
 * and returns its public URL.
 */
export async function uploadRoomPhoto(
  supabase: SupabaseClient,
  userId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith("image/")) {
    return { error: "Please select an image file (JPG, PNG, or WebP)." };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { error: "Photo must be 10 MB or smaller." };
  }

  const objectPath = `${userId}/${Date.now()}-${sanitizeFilename(file.name)}`;
  const { error } = await supabase.storage
    .from("room-photos")
    .upload(objectPath, file, { upsert: true, contentType: file.type });

  if (error) {
    return { error: error.message };
  }

  const { data } = supabase.storage
    .from("room-photos")
    .getPublicUrl(objectPath);

  return { url: data.publicUrl };
}

/**
 * Uploads multiple room photos to `room-photos` bucket and returns all public URLs.
 */
export async function uploadRoomPhotos(
  supabase: SupabaseClient,
  userId: string,
  files: File[]
): Promise<{ urls: string[]; errors: string[] }> {
  const urls: string[] = [];
  const errors: string[] = [];

  for (const file of files) {
    const res = await uploadRoomPhoto(supabase, userId, file);
    if (res.url) urls.push(res.url);
    if (res.error) errors.push(`${file.name}: ${res.error}`);
  }

  return { urls, errors };
}

/**
 * Validates (<= 50MB and MP4/MOV/WebM) and uploads a 60s walkthrough video
 * to the `video-tours` bucket (`{user_id}/{timestamp}-{filename}`).
 */
export async function uploadVideoTour(
  supabase: SupabaseClient,
  userId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  const lower = file.name.toLowerCase();
  const hasAllowedExt =
    lower.endsWith(".mp4") || lower.endsWith(".mov") || lower.endsWith(".webm");

  if (!ALLOWED_VIDEO_TYPES.has(file.type) && !hasAllowedExt) {
    return { error: "Video must be MP4, MOV, or WebM format." };
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return { error: "Video walkthrough must be 50 MB or smaller." };
  }

  const objectPath = `${userId}/${Date.now()}-${sanitizeFilename(file.name)}`;
  const { error } = await supabase.storage
    .from("video-tours")
    .upload(objectPath, file, {
      upsert: true,
      contentType: file.type || "video/mp4",
    });

  if (error) {
    return { error: error.message };
  }

  const { data } = supabase.storage
    .from("video-tours")
    .getPublicUrl(objectPath);

  return { url: data.publicUrl };
}
