import { S3Client } from "@aws-sdk/client-s3";
import { getS3Env } from "@/lib/env/server";

let client: S3Client | undefined;

export function getS3Client(): S3Client {
  if (!client) {
    const { AWS_REGION } = getS3Env();
    client = new S3Client({ region: AWS_REGION });
  }
  return client;
}
