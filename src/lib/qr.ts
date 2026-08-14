import { createHmac, timingSafeEqual } from "crypto";

const SECRET = process.env.QR_SIGNING_SECRET ?? "dev-only-insecure-secret";

export function signQrToken(eventId: string, registrationId: string): string {
  const payload = `${eventId}.${registrationId}`;
  const sig = createHmac("sha256", SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyQrToken(
  token: string
): { eventId: string; registrationId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [eventId, registrationId, sig] = parts;

  const expected = createHmac("sha256", SECRET)
    .update(`${eventId}.${registrationId}`)
    .digest("hex");

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  return { eventId, registrationId };
}
