import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "@/lib/env";

export function resultCardObjectKey(eventId: string, participationId: string) {
  return `events/${eventId}/cards/${participationId}.png`;
}

function publicUrlFor(key: string) {
  const base = env().S3_PUBLIC_URL.replace(/\/$/u, "");
  return `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function uploadResultCard(key: string, image: Buffer) {
  const configuration = env();
  const client = new S3Client({
    endpoint: configuration.S3_ENDPOINT,
    region: configuration.S3_REGION,
    forcePathStyle: configuration.S3_FORCE_PATH_STYLE,
    credentials: { accessKeyId: configuration.S3_ACCESS_KEY_ID, secretAccessKey: configuration.S3_SECRET_ACCESS_KEY },
  });
  await client.send(new PutObjectCommand({ Bucket: configuration.S3_BUCKET, Key: key, Body: image, ContentType: "image/png" }));
  return publicUrlFor(key);
}
