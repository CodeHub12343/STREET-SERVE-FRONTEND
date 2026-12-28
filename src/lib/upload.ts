/**
 * Image upload via the backend's presigned R2 flow (DATA_FETCHING_STRATEGY.md §7):
 *   1. POST /storage/upload-url { contentType, purpose } → { uploadUrl, fileKey, publicUrl }
 *   2. PUT the raw file directly to uploadUrl (never through our API)
 *   3. return the fileKey/publicUrl to attach to the domain resource
 * Client-side type/size validation happens before requesting a URL.
 */
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';

export interface PresignResponse {
  uploadUrl: string;
  /** What the backend actually returns (storage `createUploadUrl` → `{ key, uploadUrl, publicUrl }`). */
  key?: string;
  /** Older name some callers expected; the backend never sent it, so `key` is read first. */
  fileKey?: string;
  publicUrl?: string;
}

export type UploadPurpose =
  | 'avatar'
  | 'business-cover'
  | 'business-logo'
  | 'menu-item'
  | 'condition'
  | 'evidence'
  | 'license'
  | 'promotion';

/**
 * The backend's storage `purpose` vocabulary (see storage.routes.ts UploadUrlBody). It differs
 * from the frontend's UI-oriented names, so map before sending — `purpose` is `.strict()`-validated
 * server-side and only controls the storage key prefix.
 */
const PURPOSE_MAP: Record<UploadPurpose, string> = {
  avatar: 'profile',
  'business-cover': 'product_photo',
  'business-logo': 'product_photo',
  'menu-item': 'product_photo',
  condition: 'condition_photo',
  evidence: 'dispute_evidence',
  license: 'proof',
  promotion: 'promotion_media',
};

const MAX_BYTES = 8 * 1024 * 1024; // 8MB
// The server's allow-list also includes image/heic, but a canvas can't encode it, so anything
// that goes through prepareProductPhoto() lands here as webp/jpeg regardless.
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

export async function uploadImage(
  file: File,
  purpose: UploadPurpose,
): Promise<{ fileKey: string; url: string }> {
  if (!ALLOWED.includes(file.type)) {
    throw new Error('Please use a JPG, PNG, or WebP image.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('Image must be under 8MB.');
  }

  const presign = await api.post<PresignResponse>(endpoints.uploadUrl, {
    contentType: file.type,
    purpose: PURPOSE_MAP[purpose],
  });

  /**
   * `fetch` REJECTS on a network-layer failure rather than resolving with `ok: false`, and a CORS
   * block is a network-layer failure. The `!put.ok` check below therefore never ran for the most
   * likely production fault: a raw `TypeError: Failed to fetch` escaped instead, so the user saw a
   * dead button and a console trace rather than a message.
   *
   * The bucket missing its CORS policy is a deployment mistake, not something the user can fix, but
   * silently doing nothing is the worst way to report it.
   */
  let put: Response;
  try {
    put = await fetch(presign.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    });
  } catch (cause) {
    throw new Error(
      "Couldn't reach the image server. Check your connection and try again.",
      { cause },
    );
  }
  if (!put.ok) throw new Error('Upload failed. Please try again.');

  const fileKey = presign.key ?? presign.fileKey ?? '';
  return { fileKey, url: presign.publicUrl ?? fileKey };
}
