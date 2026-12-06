import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageProvider, StoredObject } from "./types";

const UPLOAD_ROOT = path.join(process.cwd(), "storage", "uploads");

export class LocalStorageProvider implements StorageProvider {
  async put(input: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<StoredObject> {
    const absolute = path.join(UPLOAD_ROOT, input.key);
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, input.body);

    return {
      key: input.key,
      url: `/api/public/media/${input.key}`,
      sizeBytes: input.body.byteLength,
      contentType: input.contentType,
    };
  }

  async delete(key: string): Promise<void> {
    const absolute = path.join(UPLOAD_ROOT, key);
    await unlink(absolute).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
  }

  getAbsolutePath(key: string): string {
    return path.join(UPLOAD_ROOT, key);
  }
}
