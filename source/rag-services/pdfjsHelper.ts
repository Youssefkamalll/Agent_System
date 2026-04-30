import fs from "fs";
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
export async function pdfToChunks(filePath: string, chunkSize: number = 1000, overlap: number = 200) {
    // تحميل الملف
    const loadingTask = pdfjsLib.getDocument(filePath);
    const pdf = await loadingTask.promise;
    
    let fullTextWithPages: { text: string, page: number }[] = [];

    // استخراج النص من كل صفحة
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
            .map((item: any) => item.str)
            .join(" ");
            
        fullTextWithPages.push({ text: pageText, page: i });
    }

    // تقطيع النص (Chunking) مع الحفاظ على رقم الصفحة
    const chunks: { text: string, page: number }[] = [];
    
    for (const item of fullTextWithPages) {
        let start = 0;
        const text = item.text;

        while (start < text.length) {
            const end = start + chunkSize;
            chunks.push({
                text: text.substring(start, end),
                page: item.page
            });
            start += (chunkSize - overlap);
        }
    }

    return chunks;
}