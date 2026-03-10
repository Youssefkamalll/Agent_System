import axios from "axios";

export async function webSearch(query: string): Promise<string> {
    const TAVILY_API_KEY = process.env.TAVILY_API_KEY; 

    try {
        const response = await axios.post("https://api.tavily.com/search", {
            api_key: TAVILY_API_KEY,
            query: query,
            search_depth: "basic", // سريع وكافي جداً
            max_results: 3,        // كفاية 3 مواقع عشان الـ Token ميزيدش
            include_images: false,
            include_answer: false  // إحنا عايزين الـ Raw content عشان LongCat هو اللي يجاوب
        });

        // هنا بنجمع بس النصوص اللي جوه المواقع
        const results = response.data.results.map((r: any) => {
            return `[Source: ${r.title}]\nContent: ${r.content}`;
        }).join("\n\n---\n\n");

        return results || "No relevant information found on the web.";
    } catch (error) {
        console.error("❌ Web Search Error:", error);
        return "Search service is currently unavailable.";
    }
}