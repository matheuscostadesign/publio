import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function resolveEncryptionKey(explicitKey?: string): Buffer {
  const raw = explicitKey ?? process.env.ENCRYPTION_KEY;
  if (!raw || raw.trim().length < 16) {
    throw new Error(
      "ENCRYPTION_KEY não configurada ou muito curta para criptografia segura."
    );
  }

  const trimmed = raw.trim();
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }

  return createHash("sha256").update(trimmed, "utf8").digest();
}

export function encryptSecret(plainText: string, explicitKey?: string): string {
  const key = resolveEncryptionKey(explicitKey);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(payload: string, explicitKey?: string): string {
  const key = resolveEncryptionKey(explicitKey);
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Formato inválido de payload criptografado.");
  }

  const [ivHex, authTagHex, encryptedHex] = parts;
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const encrypted = Buffer.from(encryptedHex, "hex");

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}
