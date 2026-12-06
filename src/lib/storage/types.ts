export type StoredObject = {
  key: string;
  url: string;
  sizeBytes: number;
  contentType: string;
};

export interface StorageProvider {
  put(input: {
    key: string;
    body: Buffer;
    contentType: string;
  }): Promise<StoredObject>;
  delete(key: string): Promise<void>;
  getAbsolutePath?(key: string): string;
}
