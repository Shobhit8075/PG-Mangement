const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ALLOWED_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_BODY_BYTES = 12 * 1024 * 1024;

const UPLOAD_DIR = path.join(__dirname, "..", "uploads", "applications");

const ensureUploadDir = () => {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
};

const readRawBody = (req, limitBytes) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(new Error("Upload exceeds maximum allowed size (12 MB)"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", (err) => reject(err));
  });

const parseMultipartForm = async (req) => {
  const contentType = req.headers["content-type"] || "";

  if (!contentType.includes("multipart/form-data")) {
    return { fields: req.body || {}, files: {} };
  }

  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!boundaryMatch) {
    throw new Error("Invalid multipart form boundary");
  }
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const boundaryBuffer = Buffer.from(`--${boundary}`);

  const rawBuffer = await readRawBody(req, MAX_BODY_BYTES);
  const fields = {};
  const files = {};

  let pos = rawBuffer.indexOf(boundaryBuffer);
  while (pos !== -1) {
    const partStart = pos + boundaryBuffer.length;
    if (
      rawBuffer[partStart] === 45 &&
      rawBuffer[partStart + 1] === 45
    ) {
      break;
    }

    const headerStart =
      rawBuffer[partStart] === 13 && rawBuffer[partStart + 1] === 10
        ? partStart + 2
        : partStart;
    const nextBoundary = rawBuffer.indexOf(boundaryBuffer, headerStart);
    if (nextBoundary === -1) break;

    const headerEnd = rawBuffer.indexOf(Buffer.from("\r\n\r\n"), headerStart);
    if (headerEnd === -1 || headerEnd >= nextBoundary) {
      pos = nextBoundary;
      continue;
    }

    const headerText = rawBuffer.slice(headerStart, headerEnd).toString("utf8");
    // Strip trailing \r\n before the next boundary
    let bodyEnd = nextBoundary;
    if (rawBuffer[bodyEnd - 2] === 13 && rawBuffer[bodyEnd - 1] === 10) {
      bodyEnd -= 2;
    }
    const contentBuffer = rawBuffer.slice(headerEnd + 4, bodyEnd);

    const nameMatch = headerText.match(/name="([^"]+)"/i);
    if (!nameMatch) {
      pos = nextBoundary;
      continue;
    }
    const fieldName = nameMatch[1];
    const filenameMatch = headerText.match(/filename="([^"]*)"/i);

    if (filenameMatch && filenameMatch[1]) {
      const mimeMatch = headerText.match(/Content-Type:\s*([^\r\n;]+)/i);
      const mimeType = (mimeMatch ? mimeMatch[1] : "").trim().toLowerCase();
      const ext = ALLOWED_MIME[mimeType];
      if (!ext) {
        throw new Error("Only JPG, PNG, and WEBP images are allowed");
      }
      if (contentBuffer.length > MAX_FILE_BYTES) {
        throw new Error("Aadhaar photo size must be 5 MB or less");
      }
      ensureUploadDir();
      const fileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
      fs.writeFileSync(path.join(UPLOAD_DIR, fileName), contentBuffer);
      files[fieldName] = {
        fileName,
        mimeType,
        size: contentBuffer.length,
        url: `/uploads/applications/${fileName}`,
      };
    } else if (!filenameMatch) {
      fields[fieldName] = contentBuffer.toString("utf8");
    }

    pos = nextBoundary;
  }

  return { fields, files };
};

module.exports = { parseMultipartForm, UPLOAD_DIR };
