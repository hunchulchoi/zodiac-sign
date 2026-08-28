import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "@/lib/env";

export function resultCardObjectKey(eventId: string, participationId: string, claimToken?: string) {
  return `events/${eventId}/cards/${participationId}${claimToken ? `-${claimToken}` : ""}.png`;
}

function storageClient() {
  const configuration = env();
  return new S3Client({ endpoint: configuration.S3_ENDPOINT, region: configuration.S3_REGION, forcePathStyle: configuration.S3_FORCE_PATH_STYLE, credentials: { accessKeyId: configuration.S3_ACCESS_KEY_ID, secretAccessKey: configuration.S3_SECRET_ACCESS_KEY } });
}

export async function uploadResultCard(key: string, image: Buffer) {
  const configuration = env();
  await storageClient().send(new PutObjectCommand({ Bucket: configuration.S3_BUCKET, Key: key, Body: image, ContentType: "image/png" }));
}

export async function downloadResultCard(key: string): Promise<Buffer> {
  const configuration = env();
  const response = await storageClient().send(new GetObjectCommand({ Bucket: configuration.S3_BUCKET, Key: key }));
  if (!response.Body) throw new Error("Result card object is empty.");
  return Buffer.from(await response.Body.transformToByteArray());
}
