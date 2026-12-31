import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "bottle-photos";

export async function uploadBottlePhoto(
  supabase: SupabaseClient,
  userId: string,
  blob: Blob
): Promise<string> {
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Best effort: a leftover photo is harmless, so failures are only logged. */
export async function removeBottlePhoto(
  supabase: SupabaseClient,
  imageUrl: string | null
): Promise<void> {
  const path = imageUrl?.split(`/${BUCKET}/`)[1];
  if (!path) return;
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) console.warn("Could not remove bottle photo:", error.message);
}
