import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
} from "@aws-sdk/client-s3";
import { getS3Env } from "@/lib/env/server";
import { getS3Client } from "@/lib/s3/client";

export async function headObject(key: string): Promise<{ sizeBytes: number; etag: string } | null> {
  const { S3_BUCKET_NAME } = getS3Env();
  try {
    const result = await getS3Client().send(
      new HeadObjectCommand({ Bucket: S3_BUCKET_NAME, Key: key }),
    );
    return {
      sizeBytes: result.ContentLength ?? 0,
      etag: (result.ETag ?? "").replace(/"/g, ""),
    };
  } catch (error) {
    if (error instanceof NotFound) return null;
    throw error;
  }
}

const MAGIC_BYTE_SAMPLE_SIZE = 4100;

export async function readMagicBytes(key: string): Promise<Uint8Array | null> {
  const { S3_BUCKET_NAME } = getS3Env();
  const result = await getS3Client().send(
    new GetObjectCommand({
      Bucket: S3_BUCKET_NAME,
      Key: key,
      Range: `bytes=0-${MAGIC_BYTE_SAMPLE_SIZE - 1}`,
    }),
  );
  if (!result.Body) return null;
  return result.Body.transformToByteArray();
}

export async function deleteObject(key: string): Promise<void> {
  const { S3_BUCKET_NAME } = getS3Env();
  await getS3Client().send(new DeleteObjectCommand({ Bucket: S3_BUCKET_NAME, Key: key }));
}
