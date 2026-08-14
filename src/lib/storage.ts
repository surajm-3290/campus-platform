import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25MB

const ALLOWED_MIME: Record<string, string[]> = {
  pdf: ["application/pdf"],
  zip: ["application/zip", "application/x-zip-compressed"],
};

const s3 = new S3Client({
  region: process.env.S3_REGION ?? "auto",
  endpoint: process.env.S3_ENDPOINT, // set for R2; omit for AWS
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
  },
});

const BUCKET = process.env.S3_BUCKET ?? "campus-uploads";

export async function uploadSubmissionFile(
  file: File,
  allowedTypes: string[]
): Promise<string> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File exceeds the 25MB limit");
  }

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mimeOk =
    allowedTypes.includes(extension) &&
    (ALLOWED_MIME[extension] ?? []).includes(file.type);

  if (!mimeOk) {
    throw new Error(
      `File type not allowed. Accepted: ${allowedTypes.join(", ")}`
    );
  }

  const key = `submissions/${randomUUID()}.${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: file.type,
    })
  );

  const base = process.env.S3_PUBLIC_URL ?? `https://${BUCKET}.s3.amazonaws.com`;
  return `${base}/${key}`;
}
