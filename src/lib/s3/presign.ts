import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getS3Env } from "@/lib/env/server";
import { getS3Client } from "@/lib/s3/client";

const UPLOAD_URL_TTL_SECONDS = 5 * 60;
const DOWNLOAD_URL_TTL_SECONDS = 60;
const SHARE_URL_TTL_SECONDS = 5 * 60;
const PREVIEW_URL_TTL_SECONDS = 10 * 60;

export async function createUploadUrl(params: {
  key: string;
  contentType: string;
  contentLength: number;
}): Promise<string> {
  const { S3_BUCKET_NAME } = getS3Env();
  const command = new PutObjectCommand({
    Bucket: S3_BUCKET_NAME,
    Key: params.key,
    ContentType: params.contentType,
    ContentLength: params.contentLength,
  });
  return getSignedUrl(getS3Client(), command, { expiresIn: UPLOAD_URL_TTL_SECONDS });
}

export async function createDownloadUrl(params: {
  key: string;
  filename: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const { S3_BUCKET_NAME } = getS3Env();
  const command = new GetObjectCommand({
    Bucket: S3_BUCKET_NAME,
    Key: params.key,
    ResponseContentDisposition: `attachment; filename="${params.filename.replace(/"/g, "")}"`,
  });
  return getSignedUrl(getS3Client(), command, {
    expiresIn: params.expiresInSeconds ?? DOWNLOAD_URL_TTL_SECONDS,
  });
}

/**
 * Unlike createDownloadUrl (which forces a save-as via Content-Disposition:
 * attachment), this asks the browser to render the file inline - what
 * powers image thumbnails and the video/audio/PDF viewer in the preview
 * dialog.
 */
export async function createPreviewUrl(params: { key: string }): Promise<string> {
  const { S3_BUCKET_NAME } = getS3Env();
  const command = new GetObjectCommand({
    Bucket: S3_BUCKET_NAME,
    Key: params.key,
    ResponseContentDisposition: "inline",
  });
  return getSignedUrl(getS3Client(), command, { expiresIn: PREVIEW_URL_TTL_SECONDS });
}

export async function createShareUrl(params: {
  key: string;
  filename: string;
}): Promise<string> {
  return createDownloadUrl({ ...params, expiresInSeconds: SHARE_URL_TTL_SECONDS });
}
