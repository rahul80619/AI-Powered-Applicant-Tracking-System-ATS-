import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import fs from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';

const UPLOADS_DIR = path.join(__dirname, '../../uploads');
if (!existsSync(UPLOADS_DIR)) {
  mkdirSync(UPLOADS_DIR, { recursive: true });
}

let s3Client: S3Client | null = null;
const useS3 = !!(
  process.env.AWS_ACCESS_KEY_ID &&
  process.env.AWS_SECRET_ACCESS_KEY &&
  process.env.AWS_S3_BUCKET
);

if (useS3) {
  try {
    s3Client = new S3Client({
      region: process.env.AWS_REGION || 'us-east-1',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    });
    console.log('🚀 AWS S3 Upload Service configured.');
  } catch (error: any) {
    console.log('⚠️ Failed to initialize S3 client. Falling back to local storage:', error.message);
  }
} else {
  console.log('⚠️ AWS S3 credentials missing. Files will be saved locally in server "uploads/".');
}

export async function uploadFile(file: Express.Multer.File): Promise<{ url: string; key: string }> {
  const key = `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`;
  
  if (useS3 && s3Client) {
    try {
      const bucketName = process.env.AWS_S3_BUCKET!;
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      });
      await s3Client.send(command);
      const url = `https://${bucketName}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${key}`;
      return { url, key };
    } catch (error: any) {
      console.log('⚠️ S3 upload failed, falling back to local file storage:', error.message);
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
