import { extractText } from "unpdf";

export async function extractPdfText(bytes: Uint8Array): Promise<{
  text: string;
  totalPages: number;
}> {
  const result = await extractText(bytes, { mergePages: true });
  return {
    text: result.text.trim(),
    totalPages: result.totalPages,
  };
}
