import { HeadBucketCommand, S3Client } from "@aws-sdk/client-s3";

import { env } from "@/env";

const globalForS3 = globalThis as typeof globalThis & {
  __afrikvitaeS3?: S3Client;
};

export function getS3Client(): S3Client {
  if (!globalForS3.__afrikvitaeS3) {
    globalForS3.__afrikvitaeS3 = new S3Client({
      endpoint: env.S3_ENDPOINT,
      region: env.S3_REGION,
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY,
        secretAccessKey: env.S3_SECRET_KEY,
      },
    });
  }
  return globalForS3.__afrikvitaeS3;
}

export async function checkStorageHealth(): Promise<boolean> {
  const client = getS3Client();
  await client.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET }));
  return true;
}
