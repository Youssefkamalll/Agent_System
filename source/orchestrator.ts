import { PdfAgent } from "./Agents/Respond_Agent.js";
import { webSearch } from "../searchtool.js";

export class Orchestrator extends PdfAgent {
  constructor(model: string = "LongCat-Flash-Chat") {
    super(model);
  }

  /**
   * المحرك الرئيسي اللي بيقرر هيروح فين بناءً على سؤالك
   */
  async smartHandle(userInput: string, fileName: string): Promise<string> {
    // 1. مرحلة تحليل النية (Intent Analysis)
    // بنسأل LongCat يحدد المسار الأنسب للسؤال
    const routerPrompt = `
      You are a routing assistant. Analyze the user's input: "${userInput}"
      Determine the best action:
      - [PDF]: If the question is specifically about the course, lecture, or document content.
      - [WEB]: If it's a general/deep question, news, or something NOT in the PDF.
      - [CHAT]: If it's a greeting, personal question, or simple conversation.
      
      Reply with ONLY the tag: [PDF], [WEB], or [CHAT].
    `;

    const decision = await this.generate(routerPrompt, "System Router", (token) => {
    process.stdout.write(token); // This prints tokens to the console as they arrive
  });

    // 2. تنفيذ القرار (The Execution)
    
    // الحالة الأولى: البحث في الـ PDF (الـ RAG اللي عملناه)
    if (decision.includes("[PDF]")) {
      console.log("🔍 Searching in PDF document...");
      return await this.chatWithPdf(userInput, fileName);
    }

    // الحالة الثانية: البحث في الويب (Tavily)
    if (decision.includes("[WEB]")) {
      console.log("🌍 Searching the web... 🛰️");
      const searchResults = await webSearch(userInput);
      
      const webPrompt = `
        You are an expert AI with web access. Use the following search results to answer the user's question:
        
        [SEARCH RESULTS]
        ${searchResults}
        [END]

        Instructions:
        - Provide a detailed and accurate answer.
        - Cite facts from the search results.
        - Answer in the same language as the user.
      `;
      
      return await this.generate(userInput, webPrompt, (token) => {
    process.stdout.write(token); // This prints tokens to the console as they arrive
  });
    }

    // الحالة الثالثة: دردشة عادية (من الذاكرة والمعلومات العامة)
    console.log("💬 General Chat Mode...");
    return await this.generate(userInput, "You are a friendly and helpful AI assistant.", (token) => {
    process.stdout.write(token); // This prints tokens to the console as they arrive
  });
  }
}