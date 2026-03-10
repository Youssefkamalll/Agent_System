import { Pinecone } from "@pinecone-database/pinecone";
import "dotenv/config";

const pc = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
});

// صدّر الـ index
export const index = pc.Index(process.env.PINECONE_INDEX!); 

export const pdfIndex = pc.Index(process.env.PINECONE_INDEX_PDF!);

export const chatHistoryIndex = pc.Index(process.env.PINECONE_INDEX_HISTORY!);

//-----------------------------------------------------------------
// جزء ال query بي ال pinecone المعدل بالـ Metadata Filter
//-----------------------------------------------------------------

/**
 * @param vector - الـ embedding بتاع سؤال المستخدم
 * @param fileName - اسم الملف اللي عايزين ندور جواه (مثلاً sample.pdf)
 * @param topK - عدد النتائج المطلوبة
 */
export async function queryPinecone(vector: number[], fileName: string, topK = 11) {
  try {
    const response = await pdfIndex.query({
      vector: vector,
      topK: topK,
      includeMetadata: true,
      // التعديل السحري هنا 👇
      filter: {
        source: { "$eq": fileName } 
      },
    });

    return response; // response.matches فيها النتائج الخاصة بالملف ده بس
  } catch (err) {
    console.error("❌ Pinecone Query Error:", err);
    return null;
  }
}