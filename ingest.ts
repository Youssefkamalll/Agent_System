import { pdfToChunks } from "./pdfjsHelper.js";
import { createEmbedding } from "./embedding.js";
import { pdfIndex } from "./pinecone.js";
import fs from "fs";
import path from "path";

export async function ingestPDF(filePath: string) {
  try {
    const chunks: { text: string; page: number }[] = await pdfToChunks(filePath);

    if (!chunks || chunks.length === 0) {
      console.error("❌ No text found in PDF.");
      return;
    }

    // استخراج اسم الملف فقط لاستخدامه في الـ ID والـ Metadata
    const fileName = path.basename(filePath);
    const records = [];

    for (let i = 0; i < chunks.length; i++) {
      const currentChunk = chunks[i];

      if (!currentChunk) break;

      console.log(`⏳ Processing chunk ${i + 1}/${chunks.length} from ${fileName}...`);

      const embedding = await createEmbedding(currentChunk.text);

      if (embedding && Array.isArray(embedding)) {
        records.push({
          // التعديل 1: استخدام اسم الملف مع الـ index كـ ID
          // ده بيضمن إنك لو رفعت نفس الملف تاني يعمل Update مش Duplicate
          id: `${fileName}-chunk-${i}`, 
          values: embedding,
          metadata: {
            text: currentChunk.text,
            page: currentChunk.page,
            // التعديل 2: تخزين اسم الملف فقط في الـ source للفلترة السهلة
            source: fileName,
          },
        });
      } else {
        console.warn(`⚠️ Skipping chunk ${i} due to failed embedding.`);
      }
    }

    if (records.length > 0) {
      console.log(`🚀 Uploading ${records.length} vectors to Pinecone for ${fileName}...`);
      // Pinecone بيستقبل الـ records مباشرة كـ array في الـ SDK الجديد
      //await pdfIndex.upsert(records);
      await pdfIndex.upsert({
        records: records, 
      });
      console.log(`✅ ${fileName} uploaded successfully!`);
    }

  } catch (error) {
    console.error("❌ Ingestion Error:", error);
  }
}

// --------- قراءة كل ملفات PDF في مجلد ----------
const folderPath = "./test-files";
const pdfFiles = fs.readdirSync(folderPath).filter(f => f.endsWith(".pdf"));

(async () => {
  for (const fileName of pdfFiles) {
    const filePath = path.join(folderPath, fileName);
    // استخدام await هنا مهم عشان يخلص ملف ملف بالترتيب
    await ingestPDF(filePath);
  }
})();