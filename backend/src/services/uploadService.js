import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { env, cloudinaryEnabled } from '../config/env.js';
import { assertRealImages } from '../middleware/upload.js';

export const UPLOAD_DIR = path.resolve('uploads');

if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

async function saveOne(file) {
  if (cloudinaryEnabled) {
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: 'campus-lost-found', resource_type: 'image' }, (err, r) => (err ? reject(err) : resolve(r)))
        .end(file.buffer);
    });
    return { url: result.secure_url, publicId: result.public_id };
  }
  // Local development fallback
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomUUID()}${EXT[file.mimetype]}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `/uploads/${name}`, publicId: `local:${name}` };
}

export async function saveImages(files = []) {
  assertRealImages(files);
  return Promise.all(files.map(saveOne));
}

export async function deleteImages(images = []) {
  await Promise.all(
    images.map(async (img) => {
      try {
        if (img.publicId?.startsWith('local:'))
          await fs.unlink(path.join(UPLOAD_DIR, img.publicId.slice(6)));
        else if (img.publicId && cloudinaryEnabled) await cloudinary.uploader.destroy(img.publicId);
      } catch {
        /* best effort cleanup */
      }
    }),
  );
}
