import { pipeline } from '@xenova/transformers';

export async function createEmbedding(text: string) {
    try {
        // تحميل الموديل (بيتحمل أول مرة فقط وبيتم تخزينه عندك)
        // الموديل ده صغير جداً وسريع ودقيق للـ RAG
        const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');

        // توليد الـ Embedding
        const output = await extractor(text, { pooling: 'mean', normalize: true });

        // تحويل النتيجة لـ Array أرقام عادية عشان Pinecone يفهمها
        const vector = Array.from(output.data);
        
        return vector;
    } catch (error) {
        console.error("❌ Local Embedding Error:", error);
        return null;
    }
}

// تجربة الكود
createEmbedding("Hello world").then((vector) => {
    if (vector) {
        console.log("✅ Vector Generated Successfully!");
        console.log("Vector Length:", vector.length); // المفروض يطلع 384
        console.log("First 5 values:", vector.slice(0, 5));
    }
});