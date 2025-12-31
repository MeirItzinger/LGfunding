import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { processDeal } from "@/lib/processing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Simple in-memory rate limiting (per deal)
const lastRerunMap = new Map<string, number>();
const RATE_LIMIT_MS = 60000; // 1 minute

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check rate limit
    const lastRerun = lastRerunMap.get(id);
    const now = Date.now();
    
    if (lastRerun && now - lastRerun < RATE_LIMIT_MS) {
      const waitSeconds = Math.ceil((RATE_LIMIT_MS - (now - lastRerun)) / 1000);
      return NextResponse.json(
        { error: `Rate limited. Please wait ${waitSeconds} seconds before re-running analysis.` },
        { status: 429 }
      );
    }

    // Check deal exists
    const deal = await prisma.deal.findUnique({
      where: { id },
    });

    if (!deal) {
      return NextResponse.json(
        { error: "Deal not found" },
        { status: 404 }
      );
    }

    // Update rate limit
    lastRerunMap.set(id, now);

    // Start processing
    await processDeal(id);

    return NextResponse.json({ 
      success: true, 
      message: "Analysis re-run completed",
    });
  } catch (error) {
    console.error("Error re-running analysis:", error);
    return NextResponse.json(
      { error: "Failed to re-run analysis", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

