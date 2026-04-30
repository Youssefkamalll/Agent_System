import { LongcatCore } from "../AIcore&Integrations/Longcat-core.js"; // افترضت ده اسم ملفك
import { retrieveContext } from "../rag-services/retriever.js";

export class PdfAgent extends LongcatCore {
  constructor(model: string = "LongCat-Flash-Chat") {
    super(model);
  }

  /**
   * دالة الدردشة المدعومة بالـ PDF
   * @param userInput سؤال المستخدم
   * @param fileName اسم الملف المراد البحث فيه (للفلترة)
   */
  async chatWithPdf(userInput: string, fileName: string): Promise<string> {
    console.log(`🤖 Agent is thinking and searching in: ${fileName}...`);

    // 1. استخراج الـ Context من الـ PDF بناءً على السؤال
    const context = await retrieveContext(userInput, fileName, 5);

    // 2. صياغة الـ System Prompt عشان الـ AI يعرف إنه شغال RAG
    // هنا بنقوله استخدم الـ Context بس لو ملقتش إجابة قول مش عارف
    const systemPrompt = `
      You are an expert AI assistant. Use the provided context from a PDF document to answer the user's question.
      
      [CONTEXT START]
      ${context}
      [CONTEXT END]

      Instructions:
      1. Answer ONLY based on the context provided above.
      2. If the answer is not in the context, say you don't know based on the document.
      3. Keep your response professional and concise.
      4. Answer in the same language as the user's question.
    `;

    // 3. استخدام دالة generate الأصلية اللي عندك
    // دي هتشغل الـ Backoff والـ Memory والـ Retry تلقائياً
    try {
      const response = await this.generate(userInput, systemPrompt, (token) => {
    process.stdout.write(token); // This prints tokens to the console as they arrive
  });
      return response;
    } catch (error) {
      console.error("❌ Agent Chat Error:", error);
      return "Sorry, I encountered an error while processing the document.";
    }
  }
}