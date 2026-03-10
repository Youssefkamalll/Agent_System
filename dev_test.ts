import { Orchestrator } from "./orchestrator.js"; // بننادي المايسترو
import * as readline from "readline";

async function startChat() {
  // بنعمل instance من الـ Orchestrator بدل الـ Core العادي
  const bot = new Orchestrator(); 
  
  // اسم الملف اللي جربنا عليه، وده اللي تيم الباك هيبعته بعد كدة من الـ DB
  const CURRENT_PDF = "AITU_SD_L4_Lect1.pdf";

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("------------------------------------------");
  console.log("🚀 AI Agent is Online (PDF + Web + Memory)");
  console.log("Type 'exit' to quit");
  console.log("------------------------------------------");

  const ask = () => {
    rl.question("👤 You: ", async (userInput) => {
      
      if (userInput.toLowerCase() === "exit" || userInput.toLowerCase() === "quit") {
        console.log("👋 Goodbye!");
        rl.close();
        return;
      }

      console.log("🤖 Thinking... 🛰️"); // رسالة انتظار لطيفة

      try {
        // بنستخدم smartHandle بدل generate
        // الـ smartHandle هي اللي هتقرر تروح للـ PDF ولا للـ Web
        const response = await bot.smartHandle(userInput, CURRENT_PDF);
        
        console.log(`\n🤖 AI: ${response}\n`);
      } catch (error) {
        console.log("\n⚠️ Error: Connection issues. Please try again.\n");
      }

      ask();
    });
  };

  ask();
}

startChat();