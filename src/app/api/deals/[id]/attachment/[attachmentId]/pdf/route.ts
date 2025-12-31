import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; attachmentId: string }> }
) {
  try {
    const { id, attachmentId } = await params;

    // Get the attachment
    const attachment = await prisma.attachment.findFirst({
      where: {
        id: attachmentId,
        dealId: id,
      },
    });

    if (!attachment) {
      return NextResponse.json(
        { error: "Attachment not found" },
        { status: 404 }
      );
    }

    // Return PDF with appropriate headers
    const headers = new Headers();
    headers.set("Content-Type", attachment.mimeType || "application/pdf");
    headers.set("Content-Length", attachment.sizeBytes.toString());
    headers.set("Content-Disposition", `inline; filename="${attachment.filename}"`);
    headers.set("Cache-Control", "private, max-age=3600");

    return new NextResponse(new Uint8Array(attachment.content), {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("Error streaming attachment:", error);
    return NextResponse.json(
      { error: "Failed to retrieve attachment" },
      { status: 500 }
    );
  }
}

