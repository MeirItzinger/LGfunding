import crypto from "crypto";
import Busboy from "busboy";
import type { IncomingMessage } from "http";

export interface ParsedEmail {
  sender: string;
  recipient: string;
  subject: string;
  bodyPlain: string;
  attachments: ParsedAttachment[];
}

export interface ParsedAttachment {
  filename: string;
  mimeType: string;
  content: Buffer;
  sizeBytes: number;
}

const MAX_ATTACHMENT_SIZE = 15 * 1024 * 1024; // 15MB
const MAX_ATTACHMENTS = 5;

export function verifyMailgunSignature(
  timestamp: string,
  token: string,
  signature: string
): boolean {
  const signingKey = process.env.MAILGUN_WEBHOOK_SIGNING_KEY;
  
  if (!signingKey) {
    console.warn("MAILGUN_WEBHOOK_SIGNING_KEY not set - skipping signature verification");
    return true;
  }

  const encodedToken = crypto
    .createHmac("sha256", signingKey)
    .update(timestamp + token)
    .digest("hex");

  return encodedToken === signature;
}

export async function parseMailgunWebhook(
  req: IncomingMessage,
  contentType: string
): Promise<ParsedEmail> {
  return new Promise((resolve, reject) => {
    const fields: Record<string, string> = {};
    const attachments: ParsedAttachment[] = [];
    let attachmentCount = 0;

    const busboy = Busboy({ 
      headers: { "content-type": contentType },
      limits: {
        fileSize: MAX_ATTACHMENT_SIZE,
        files: MAX_ATTACHMENTS,
      },
    });

    busboy.on("field", (name: string, value: string) => {
      fields[name] = value;
    });

    busboy.on("file", (name: string, file: NodeJS.ReadableStream, info: { filename: string; mimeType: string }) => {
      // Only process PDF attachments
      if (!info.mimeType.includes("pdf") && !info.filename.toLowerCase().endsWith(".pdf")) {
        file.resume(); // Drain the stream
        return;
      }

      if (attachmentCount >= MAX_ATTACHMENTS) {
        file.resume();
        return;
      }

      attachmentCount++;
      const chunks: Buffer[] = [];
      let size = 0;

      file.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size <= MAX_ATTACHMENT_SIZE) {
          chunks.push(chunk);
        }
      });

      file.on("end", () => {
        if (size <= MAX_ATTACHMENT_SIZE && chunks.length > 0) {
          const content = Buffer.concat(chunks);
          attachments.push({
            filename: info.filename || `attachment-${attachmentCount}.pdf`,
            mimeType: info.mimeType || "application/pdf",
            content,
            sizeBytes: content.length,
          });
        }
      });
    });

    busboy.on("finish", () => {
      const result: ParsedEmail = {
        sender: fields.sender || fields.from || "",
        recipient: fields.recipient || fields.To || "",
        subject: fields.subject || fields.Subject || "(No Subject)",
        bodyPlain: fields["body-plain"] || fields.bodyPlain || "",
        attachments,
      };
      resolve(result);
    });

    busboy.on("error", (err: Error) => {
      reject(err);
    });

    req.pipe(busboy);
  });
}

// Extract email address from "Name <email@domain.com>" format
export function extractEmailAddress(emailString: string): string {
  const match = emailString.match(/<([^>]+)>/);
  return match ? match[1] : emailString.trim();
}

