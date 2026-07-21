import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

export interface StorageWriteInput {
  bucket: string;
  originalName: string;
  buffer: Buffer;
}

@Injectable()
export class LocalStorageService {
  constructor(private readonly configService: ConfigService) {}

  async write(input: StorageWriteInput) {
    const root = this.configService.get('LOCAL_STORAGE_ROOT') ?? './storage';
    const safeExtension = extname(input.originalName) || '.bin';
    const key = `${input.bucket}/${randomUUID()}${safeExtension}`;
    const destination = join(root, key);

    await mkdir(join(root, input.bucket), { recursive: true });
    await writeFile(destination, input.buffer);

    return { provider: 'local', key, path: destination };
  }
}
