import { createEmbedding } from "./embedding.js";
import { queryPinecone } from "./pinecone.js";

/**
 * @param question - سؤال المستخدم بالنص
 * @param fileName - اسم الملف اللي عايزين ندور جواه (عشان الفلتر)
 * @param topK - عدد الـ chunks اللي عايزين نرجعها
 */
export async function retrieveContext(question: string, fileName: string, topK = 11) {
  // 1. تحويل السؤال لـ Vector
  const vector = await createEmbedding(question);
  
  if (!vector || !Array.isArray(vector)) {
    console.error("❌ Error creating embedding for the question.");
    return "Error creating embedding";
  }

  // 2. البحث في Pinecone باستخدام الـ Vector واسم الملف (الـ Filter)
  // لاحظ إننا بعتنا الـ fileName هنا 👇
  const results = await queryPinecone(vector, fileName, topK);

  if (!results || !results.matches || results.matches.length === 0) {
    console.warn(`⚠️ No matches found in file: ${fileName}`);
    return "No results found in the specified document.";
  }

  // 3. تجميع النصوص (Context) من الـ metadata
  const contexts = results.matches.map((m: any, i: number) => {
    // التأكد إن النص موجود في الـ metadata
    const text = m.metadata?.text || "No text content found";
    const page = m.metadata?.page ? `(Page: ${m.metadata.page})` : "";
    
    return `[Source: ${i + 1}] ${page}\nContent: ${text}`;
  });

  // دمج النصوص بفاصل عشان الـ Agent يقرأهم كقطع منفصلة
  return contexts.join("\n\n---\n\n");
}