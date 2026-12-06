import type { StorageProvider } from "./types";

/**
 * Production object storage. Kept behind a runtime import so the default
 * local driver does not require AWS credentials or the SDK at build time.
 */
export async function createS3StorageProvider(): Promise<StorageProvider> {
  throw new Error(
    "S3 storage is not bundled by default. Install @aws-sdk/client-s3 and wire it in src/lib/storage/s3-storage.ts, or keep STORAGE_DRIVER=local during development.",
  );
}
