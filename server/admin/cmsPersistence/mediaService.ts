import {
  getBlogCmsRepository,
  getBlogMediaBlobStore,
  type BlogCmsRepository,
  type BlogMediaBlobStore,
  type BlogMediaRecord,
} from './index.ts';
import { validateBlogMediaBase64 } from './mediaValidation.ts';

/**
 * Uploads a validated raster image to the configured blob store and records
 * separate metadata inside the configured repository. If metadata persistence
 * fails, automatically removes the uploaded blob to prevent orphan files.
 */
export async function uploadBlogMediaAsset(input: {
  dataUrlOrBase64: string;
  mimeType?: string;
  altText?: string;
  actorLabel?: string;
  repo?: BlogCmsRepository;
  blobStore?: BlogMediaBlobStore;
}): Promise<BlogMediaRecord> {
  const repo = input.repo || getBlogCmsRepository();
  const blobStore = input.blobStore || getBlogMediaBlobStore();

  const validated = validateBlogMediaBase64({
    dataUrlOrBase64: input.dataUrlOrBase64,
    mimeType: input.mimeType,
  });

  await blobStore.putObject({
    storageKey: validated.storageKey,
    buffer: validated.buffer,
    mimeType: validated.mimeType,
  });

  try {
    const status = await repo.getStatus();
    const record: BlogMediaRecord = {
      id: `media-${validated.filename.replace(/\./g, '-')}`,
      storageProvider:
        blobStore.provider === 'supabase_storage' ? 'supabase_storage' : 'local_dev_disk',
      bucketName: status.mediaBucket,
      storageKey: validated.storageKey,
      filename: validated.filename,
      url: `/api/media/blog/${validated.filename}`,
      mimeType: validated.mimeType,
      sizeBytes: validated.sizeBytes,
      sha256: validated.sha256,
      visibility: 'private', // Promoted to 'public' automatically once referenced by a published post
      altText: (input.altText || '').trim().slice(0, 240),
      uploadedBy: (input.actorLabel || 'wpc-owner').trim().slice(0, 80),
      uploadedAt: new Date().toISOString(),
    };
    return await repo.saveMediaRecord(record);
  } catch (err) {
    // Roll back binary blob so partial writes never leave orphaned files
    await blobStore.deleteObject(validated.storageKey).catch(() => {});
    throw err;
  }
}
