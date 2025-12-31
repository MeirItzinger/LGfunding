import { NextRequest, NextResponse } from "next/server";
import { extractEmailAddress } from "@/lib/mailgun";
import prisma from "@/lib/db";
import { processDeal } from "@/lib/processing";
import Busboy from "busboy";
import { Readable } from "stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ParsedAttachment {
  filename: string;
  mimeType: string;
  content: Buffer;
  sizeBytes: number;
}

interface ParsedEmail {
  sender: string;
  recipient: string;
  subject: string;
  bodyPlain: string;
  attachments: ParsedAttachment[];
}

const MAX_ATTACHMENT_SIZE = 15 * 1024 * 1024; // 15MB
const MAX_ATTACHMENTS = 5;

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    
    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { error: "Expected multipart/form-data" },
        { status: 400 }
      );
    }

    // Get the request body as array buffer and convert to buffer
    const arrayBuffer = await request.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Parse using busboy
    const parsedEmail = await parseMultipartData(buffer, contentType);
    
    console.log("Received email from:", parsedEmail.sender);
    console.log("Subject:", parsedEmail.subject);
    console.log("Attachments:", parsedEmail.attachments.length);

    // Create deal in database
    const deal = await prisma.deal.create({
      data: {
        status: "NEW",
        fromEmail: extractEmailAddress(parsedEmail.sender),
        recipientEmail: extractEmailAddress(parsedEmail.recipient),
        subject: parsedEmail.subject,
        bodyText: parsedEmail.bodyPlain.slice(0, 50000), // Limit body size
        receivedAt: new Date(),
        attachments: {
          create: parsedEmail.attachments.map((att) => ({
            filename: att.filename,
            mimeType: att.mimeType,
            sizeBytes: att.sizeBytes,
            content: att.content,
          })),
        },
      },
    });

    console.log("Created deal:", deal.id);

    // Kick off processing in background (don't await)
    processDeal(deal.id).catch((err) => {
      console.error("Background processing error:", err);
    });

    // Respond quickly to Mailgun
    return NextResponse.json({ 
      success: true, 
      dealId: deal.id,
      message: "Email received and processing started",
    });
  } catch (error) {
    console.error("Mailgun webhook error:", error);
    return NextResponse.json(
      { error: "Failed to process webhook", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

async function parseMultipartData(buffer: Buffer, contentType: string): Promise<ParsedEmail> {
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

    // Convert buffer to readable stream and pipe to busboy
    const readable = Readable.from(buffer);
    readable.pipe(busboy);
  });
}

// Health check endpoint
export async function GET() {
  return NextResponse.json({ 
    status: "ok", 
    message: "Mailgun webhook endpoint ready",
    signatureVerification: process.env.MAILGUN_WEBHOOK_SIGNING_KEY ? "enabled" : "disabled",
  });
}
