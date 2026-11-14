const SESSION_COOKIE_NAME = "sde_session";
const DEFAULT_USERNAME = "admin";
const DEFAULT_PASSWORD = "sde@solar2026";
const DEFAULT_SECRET = "sde-secret-key-3f9b8c21a4e76d5e10";

export function getAdminCredentials() {
  return {
    username: process.env.ADMIN_USERNAME || DEFAULT_USERNAME,
    password: process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD,
    secret: process.env.SESSION_SECRET || DEFAULT_SECRET,
  };
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createSessionToken(username: string): Promise<string> {
  const { secret } = getAdminCredentials();
  const key = await getHmacKey(secret);
  const enc = new TextEncoder();
  const expiry = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const payloadStr = JSON.stringify({ u: username, exp: expiry });
  const payloadBase64 = Buffer.from(payloadStr, "utf8").toString("base64url");

  const sigBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(payloadBase64));
  const sigHex = Buffer.from(sigBuffer).toString("hex");

  return `${payloadBase64}.${sigHex}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<{ valid: boolean; username?: string }> {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };

  const [payloadBase64, sigHex] = parts;

  try {
    const { secret } = getAdminCredentials();
    const key = await getHmacKey(secret);
    const enc = new TextEncoder();

    const expectedSig = await crypto.subtle.sign("HMAC", key, enc.encode(payloadBase64));
    const expectedSigHex = Buffer.from(expectedSig).toString("hex");

    if (sigHex !== expectedSigHex) {
      return { valid: false };
    }

    const payloadJson = Buffer.from(payloadBase64, "base64url").toString("utf8");
    const payload = JSON.parse(payloadJson);

    if (!payload.exp || Date.now() > payload.exp) {
      return { valid: false };
    }

    return { valid: true, username: payload.u };
  } catch (e) {
    return { valid: false };
  }
}

export { SESSION_COOKIE_NAME };

