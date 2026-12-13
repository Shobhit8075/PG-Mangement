
const crypto = require("crypto");

const getSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET is missing or too short. Set a secure secret of at least 32 characters."
    );
  }

  return secret;
};

const base64UrlEncode = (input) =>
  Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const base64UrlDecode = (str) => {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64").toString("utf8");
};

const signToken = (payload, expiresInSeconds = 60 * 60 * 24 * 7) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Invalid JWT payload");
  }

  if (!Number.isFinite(expiresInSeconds) || expiresInSeconds <= 0) {
    throw new Error("Invalid token expiry");
  }

  const secret = getSecret();

  const header = base64UrlEncode(
    JSON.stringify({ alg: "HS256", typ: "JWT" })
  );

  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;

  const body = base64UrlEncode(
    JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp })
  );

  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${header}.${body}`)
    .digest("base64url");

  return `${header}.${body}.${signature}`;
};

const verifyToken = (token) => {
  if (!token || typeof token !== "string") return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [header, body, signature] = parts;

    const decodedHeader = JSON.parse(base64UrlDecode(header));

    if (decodedHeader.alg !== "HS256" || decodedHeader.typ !== "JWT") {
      return null;
    }

    const expected = crypto
      .createHmac("sha256", getSecret())
      .update(`${header}.${body}`)
      .digest();

    const received = Buffer.from(signature, "base64url");

    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(received, expected)
    ) {
      return null;
    }

    const decoded = JSON.parse(base64UrlDecode(body));
    const now = Math.floor(Date.now() / 1000);

    if (
      !decoded ||
      typeof decoded !== "object" ||
      !Number.isFinite(decoded.exp) ||
      decoded.exp <= now
    ) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
};

const hashPassword = (password) => {
  if (typeof password !== "string" || password.length < 8) {
    throw new Error("Password must contain at least 8 characters");
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");

  return `${salt}:${hash}`;
};

const verifyPassword = (password, storedHash) => {
  if (
    typeof password !== "string" ||
    typeof storedHash !== "string"
  ) {
    return false;
  }

  const parts = storedHash.split(":");

  if (parts.length !== 2) return false;

  const [salt, original] = parts;

  if (!/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(original)) {
    return false;
  }

  try {
    const hash = crypto.scryptSync(password, salt, 64);
    const originalBuffer = Buffer.from(original, "hex");

    return crypto.timingSafeEqual(hash, originalBuffer);
  } catch {
    return false;
  }
};

module.exports = {
  signToken,
  verifyToken,
  hashPassword,
  verifyPassword,
};
