import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';
import fs from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';

const UPLOADS_DIR = path.join(__dirname, '../../uploads');
if (!existsSync(UPLOADS_DIR)) {
  mkdirSync(UPLOADS_DIR, { recursive: true });
}

const useCloudinary = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (useCloudinary) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log('🚀 Cloudinary Upload Service configured.');
} else {
  console.log('⚠️ Cloudinary credentials missing. Files will be saved locally in server "uploads/".');
}

export async function uploadFile(file: Express.Multer.File): Promise<{ url: string; key: string }> {
  const key = `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`;

  if (useCloudinary) {
    try {
      const uploadResult = await new Promise<{ url: string; key: string }>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: 'resumes',
            public_id: path.parse(key).name,
            resource_type: 'raw',
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve({
                url: result?.secure_url || result?.url || '',
                key: result?.public_id || key,
              });
            }
          }
        );

        const readableStream = new Readable();
        readableStream.push(file.buffer);
        readableStream.push(null);
        readableStream.pipe(uploadStream);
      });
      return uploadResult;
    } catch (error: any) {
      console.log('⚠️ Cloudinary upload failed, falling back to local file storage:', error.message);
    }
  }

  // Local storage fallback
  const filePath = path.join(UPLOADS_DIR, key);
  await fs.writeFile(filePath, file.buffer);

  const port = process.env.PORT || 5001;
  const url = `http://localhost:${port}/uploads/${key}`;
  return { url, key };
}

export { UPLOADS_DIR };
