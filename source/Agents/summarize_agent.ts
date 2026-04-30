import fs from "fs";
import "dotenv/config";
import { LongcatCore } from "../AIcore&Integrations/Longcat-core.js";
import axios from "axios";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";


const LONGCAT_API_KEY = process.env.LONGCAT_API_KEY;

const client = axios.create({
      baseURL: "https://api.longcat.chat/openai/v1",
      headers: {
        Authorization: `Bearer ${LONGCAT_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 40000,
    });

async function extractTextFromPDF(pdfPath: string): Promise<string> {
  const data = new Uint8Array(fs.readFileSync(pdfPath));

  const loadingTask = pdfjsLib.getDocument({ data });
  const pdf = await loadingTask.promise;

  let fullText = "";

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    const pageText = content.items
      .map((item: any) => item.str)
      .join(" ");

    fullText += pageText + "\n";
  }

  return fullText;
}

async function runAgent() {
  const pdfPath = "./test-files/sample.pdf";

  console.log("📌 Reading PDF:", pdfPath);

  const fullText = await extractTextFromPDF(pdfPath);

  console.log("✅ PDF Text Extracted!");
  console.log("📌 Text length:", fullText.length);

  // تقسيم النص لـ chunks
  const chunkSize = 2000;
  const chunks: string[] = [];

  for (let i = 0; i < fullText.length; i += chunkSize) {
    chunks.push(fullText.slice(i, i + chunkSize));
  }

  console.log("✅ Total chunks:", chunks.length);

  const summaries: string[] = [];

  for (let i = 0; i < chunks.length; i++) {
    console.log(`⏳ Summarizing chunk ${i + 1}/${chunks.length}...`);

   const summary = await client.post("/chat/completions", {
          model: "LongCat-Flash-Chat",
          // messages: chunks[i],
          messages: [
          {
            role: "system",
            content: `You are a professional summarization assistant.
                  Summarize the given text clearly and accurately.
                  Focus on key points only.
                  Avoid repeating the original text.
                  Write the summary in English.`,
          },
          {
            role: "user",
            content: `Summarize this text:\n\n${chunks[i]}`,
          },
        ],

          temperature: 0.3,
          max_tokens: 1000,
        });
        console.log("data: ", summary.data.choices[0].message.content)
    summaries.push(summary.data.choices[0].message.content);
  }

  const finalSummary = summaries.join("\n\n");

  console.log("\n================ FINAL SUMMARY ================\n");
  console.log(finalSummary);

  fs.writeFileSync("./final-summary.txt", finalSummary, "utf-8");
  console.log("\n✅ Summary saved to final-summary.txt");
}

runAgent().catch((err) => {
  console.error("❌ Agent crashed:", err);
});
