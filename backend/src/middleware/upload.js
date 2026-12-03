import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

// Files are kept in memory, validated, then handed to uploadService
export const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.includes(file.mimetype)
      ? cb(null, true)
      : cb(ApiError.badRequest('Only JPG, PNG or WebP images are allowed')),
}).array('images', 4);

// Checks real file signatures so a renamed .exe cannot pass as an image
export function assertRealImages(files = []) {
  for (const f of files) {
    const b = f.buffer;
    const isJpg = b[0] === 0xff && b[1] === 0xd8;
    const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    const isWebp = b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP';
    if (!isJpg && !isPng && !isWebp) throw ApiError.badRequest('One of the files is not a valid image');
  }
}
