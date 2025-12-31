// PDF text extraction using pdf-parse
// Note: pdf-parse works well for text-based PDFs

interface PDFParseResult {
  text: string;
  numpages: number;
  info: Record<string, unknown>;
}

export async function extractTextFromPDF(pdfBuffer: Buffer): Promise<string> {
  try {
    // Dynamic import to avoid issues with SSR
    const pdfParse = (await import("pdf-parse")).default;
    
    const data: PDFParseResult = await pdfParse(pdfBuffer);
    
    // Return extracted text, trimmed
    return data.text?.trim() || "";
  } catch (error) {
    console.error("PDF text extraction error:", error);
    return "";
  }
}

export function isTextExtractionSuccessful(text: string): boolean {
  // Check if we got meaningful text (more than just whitespace and random chars)
  const cleanText = text.replace(/\s+/g, " ").trim();
  
  // Consider successful if we have at least 100 chars of content
  return cleanText.length >= 100;
}

