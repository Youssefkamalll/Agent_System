import "dotenv/config";
import axios, { AxiosInstance } from "axios";
import {IncomingMessage} from "http";
import * as fs from "fs"; 

const LONGCAT_API_KEY = process.env.LONGCAT_API_KEY;

if (!LONGCAT_API_KEY) {
  console.error("⚠️ LONGCAT_API_KEY غير موجود في ملف .env");
  process.exit(1);
}

interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}


export class LongcatCore {
  private client: AxiosInstance;
  private history: Message[] = [];
  private maxMemory = 15;
  private model: string;
  
  private memoryPath="./memory.json"; // دا ملف الي هيتخزن فيه الشاتات القديمه

  constructor(model: string = "LongCat-Flash-Chat") {
    this.model = model;
    this.loadMemory();

    this.client = axios.create({
      baseURL: "https://api.longcat.chat/openai/v1",
      headers: {
        Authorization: `Bearer ${LONGCAT_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 40000,
    });
  }

  // حفظ الرسائل مع تحديد أقصى حجم للذاكرة
  //private pushToMemory(message: Message) {
    //this.history.push(message);

    //if (this.history.length > this.maxMemory) {
      //this.history.shift();
    //}
  //}

  //clearHistory() {
    //this.history = [];
  //}
  

  clearHistory() {
    this.history = [];
    if (fs.existsSync(this.memoryPath)) {
      fs.unlinkSync(this.memoryPath); // بيمسح ملف الـ JSON من الجهاز
    }
    console.log("🧹 Memory cleared and file deleted.");
  }

  getHistory() {
    return this.history;
  }
   // 1. دالة قراءة الذاكرة من الملف
  private loadMemory() {
    if (fs.existsSync(this.memoryPath)) {
      try {
        const data = fs.readFileSync(this.memoryPath, "utf-8");
        this.history = JSON.parse(data);
        console.log("💾 Previous memory loaded.");
      } catch (e) {
        this.history = [];
      }
    }
  }

  // 2. دالة حفظ الذاكرة في الملف
  private saveMemory() {
    fs.writeFileSync(this.memoryPath, JSON.stringify(this.history, null, 2));
  }

  // 3. تعديل دالة الإضافة للذاكرة (حدث السطر الأخير فيها)
  private pushToMemory(message: Message) {
    this.history.push(message);
    if (this.history.length > this.maxMemory) {
      this.history.shift();
    }
    this.saveMemory(); // ضيف السطر ده عشان يحفظ في الملف بعد كل رسالة
  }
 

  async generate(
    userInput: string,
    systemPrompt: string,
    onToken: (token: string) => void,
    temperature: number = 0.3,
    retries: number = 3, // عدد المحاولات في حالة ضغط السيرفر
  ): Promise<string> {
    
    // قاموس رسائل الخطأ والانتظار باللغات الست
    const messages: any = {
      en: { busy: "⚠️ Server busy. Retrying...", noResponse: "🌐 No connection from server." },
      ar: { busy: "⚠️ السيرفر مشغول، جاري إعادة المحاولة...", noResponse: "🌐 عذراً، لا يوجد اتصال بالسيرفر." },
      de: { busy: "⚠️ Server beschäftigt. Erneuter Versuch...", noResponse: "🌐 Keine Verbindung zum Server." },
      es: { busy: "⚠️ Servidor ocupado. Reintentando...", noResponse: "🌐 Sin conexión con el servidor." },
      fr: { busy: "⚠️ Serveur occupé. Nouvelle tentative...", noResponse: "🌐 Pas de connexion au serveur." },
      it: { busy: "⚠️ Server occupato. Riprovo...", noResponse: "🌐 Nessuna connessione al server." }
    };

    // اكتشاف اللغة يدوياً بناءً على الحروف المميزة لكل لغة
    let lang = 'en'; // الافتراضي إنجليزي

    if (/[\u0600-\u06FF]/.test(userInput)) {
      lang = 'ar'; // عربي
    } else if (/[äöüßÄÖÜ]/.test(userInput)) {
      lang = 'de'; // ألماني
    } else if (/[ñáéíóúÁÉÍÓÚ¿¡]/.test(userInput)) {
      lang = 'es'; // إسباني
    } else if (/[àâçéèêëîïôûùÀÂÇÉÈÊËÎÏÔÛÙ]/.test(userInput)) {
      lang = 'fr'; // فرنسي
    } else if (/[àèéìíîòóùúÀÈÉÌÍÎÒÓÙÚ]/.test(userInput)) {
      lang = 'it'; // إيطالي
    }

    // حلقة المحاولات التلقائية (Retry Loop)
    for (let i = 0; i < retries; i++) {
      try {
        const payload: Message[] = [];

        if (systemPrompt) {
          payload.push({ role: "system", content: systemPrompt });
        }

        // دمج الذاكرة ورسالة المستخدم الحالية
        payload.push(...this.history);
        payload.push({ role: "user", content: userInput });

        const response = await this.client.post("/chat/completions", {
          model: this.model,
          messages: payload,
          temperature,
          stream: true,
          max_tokens: 1000,
        }, {
          responseType: "stream"
        });


        const stream = response.data as IncomingMessage
        let fullReply = "";

        return new Promise<string>((resolve, reject) => {
        stream.on('data', (chunk: Buffer) => {
              const lines = chunk.toString().split('\n');
              
              for (const line of lines) {
                const message = line.replace(/^data: /, '').trim();
                
                if (message === '' || message === '[DONE]') continue;

                try {
                  const parsed = JSON.parse(message);
                  const content = parsed.choices[0]?.delta?.content;
                  
                  if (content) {
                    fullReply += content;
                    if (onToken) onToken(content); // 3. Push token to callback
                  }
                } catch (e) {
                  // Ignore parsing errors for partial chunks
                }
              }
          });

          stream.on("end", () => {
            this.pushToMemory({role: "user", content: userInput})
            this.pushToMemory({role: "assistant", content: fullReply})

            resolve(fullReply)
          })

          
          stream.on('error', (err) => reject(err));
        })


        // const reply = response.data.choices[0].message.content;

        // // تحديث الذاكرة بعد النجاح
        // this.pushToMemory({ role: "user", content: userInput });
        // this.pushToMemory({ role: "assistant", content: reply });

        // return reply;

      } catch (error: any) {
        // فحص إذا كان الخطأ هو ضغط السيرفر (429) وهناك محاولات متبقية
        if (error.response?.status === 429 && i < retries - 1) {
          // حساب وقت الانتظار (Exponential Backoff): 1s, 2s, 4s...
          const waitTime = Math.pow(2, i) * 1000; 
          
          console.warn(`${messages[lang].busy} (${i + 1}/${retries}) - Waiting ${waitTime/1000}s`);
          
          // الانتظار قبل المحاولة التالية
          await new Promise(res => setTimeout(res, waitTime));
          continue; // العودة لبداية الحلقة للمحاولة مجدداً
        }

        // إذا وصلنا هنا، يعني إما الخطأ ليس 429 أو نفدت المحاولات
        console.error("❌ Longcat Error Details:");
        if (error.response) {
          console.error(`Status: ${error.response.status}`);
          console.error("Data:", error.response.data);
        } else if (error.request) {
          console.error(messages[lang].noResponse);
        } else {
          console.error("Message:", error.message);
        }

        throw error; // تمرير الخطأ للملف الأصلي (dev_test.ts)
      }
    }
    throw new Error("Maximum retries reached due to server limit.");
  }
}