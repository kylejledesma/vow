import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';

export interface StorageAdapter {
  /** Saves a buffer under a relative key and returns a URL path the client can fetch. */
  save(key: string, data: Buffer, contentType: string): Promise<string>;
  urlFor(key: string): string;
}

const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads');

class LocalStorageAdapter implements StorageAdapter {
  async save(key: string, data: Buffer): Promise<string> {
    const dest = path.join(UPLOAD_ROOT, key);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, data);
    return this.urlFor(key);
  }

  urlFor(key: string): string {
    return `/uploads/${key}`;
  }
}

class S3StorageAdapter implements StorageAdapter {
  async save(key: string, data: Buffer, contentType: string): Promise<string> {
    const endpoint = config.s3Endpoint || `https://s3.${config.s3Region}.amazonaws.com`;
    const url = `${endpoint}/${config.s3Bucket}/${key}`;
    // Minimal PUT using a presigned-free approach is out of scope for a dev stand-in;
    // real deployments should swap in the official AWS SDK here.
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: data,
    });
    if (!res.ok) throw new Error(`S3 upload failed: ${res.status}`);
    return this.urlFor(key);
  }

  urlFor(key: string): string {
    const endpoint = config.s3Endpoint || `https://s3.${config.s3Region}.amazonaws.com`;
    return `${endpoint}/${config.s3Bucket}/${key}`;
  }
}

export const storageAdapter: StorageAdapter =
  config.storageDriver === 's3' ? new S3StorageAdapter() : new LocalStorageAdapter();

export { UPLOAD_ROOT };
