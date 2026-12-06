import { env } from "@/lib/env";
import { LocalStorageProvider } from "./local-storage";
import { createS3StorageProvider } from "./s3-storage";
import type { StorageProvider } from "./types";

let cached: StorageProvider | undefined;

export async function getStorage(): Promise<StorageProvider> {
  if (cached) return cached;

  cached =
    env.STORAGE_DRIVER === "s3"
      ? await createS3StorageProvider()
      : new LocalStorageProvider();

  return cached;
}

export function resetStorageCache(): void {
  cached = undefined;
}
