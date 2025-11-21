import { GoogleGenAI, Type } from "@google/genai";
import { AiInsight, CountryData } from "../types";

const apiKey = process.env.API_KEY || ''; // Fallback only for compilation, runtime requires env
const ai = new GoogleGenAI({ apiKey });

const modelName = 'gemini-2.5-flash';

export const getCountryAnalysis = async (country: CountryData): Promise<AiInsight> => {
  if (!apiKey) {
    console.warn("No API Key provided");
    return {
      summary: "API 密钥丢失，请配置环境变量。",
      drivers: ["无数据"],
      risks: ["无数据"],
      outlook: "无数据"
    };
  }

  const prompt = `Analyze the economy of ${country.name} (GDP: $${country.gdp}B, Growth: ${country.growthRate}%). 
  Provide a concise structured analysis including a summary, key growth drivers, potential economic risks, and a short-term outlook.
  Focus on 2024-2025 trends.
  
  IMPORTANT: Provide the response strictly in Simplified Chinese (简体中文).
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "2句话总结当前经济状况 (中文)" },
            drivers: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3个主要的增长驱动力 (中文)" },
            risks: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3个主要的经济风险 (中文)" },
            outlook: { type: Type.STRING, description: "短期经济展望 (中文)" }
          },
          required: ["summary", "drivers", "risks", "outlook"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text) as AiInsight;
  } catch (error) {
    console.error("Gemini analysis failed:", error);
    return {
      summary: "暂时无法生成分析。",
      drivers: ["数据不可用"],
      risks: ["数据不可用"],
      outlook: "请稍后再试。"
    };
  }
};

export const chatWithEconomist = async (history: {role: string, parts: {text: string}[]}[], message: string) => {
    if (!apiKey) return "请配置您的 API 密钥。";
    
    try {
        const chat = ai.chats.create({
            model: modelName,
            history: history,
            config: {
                systemInstruction: "You are a world-class senior economist. Keep answers concise, data-driven, and insightful. Focus on GDP, trade, and macroeconomics. ALWAYS reply in Simplified Chinese (简体中文)."
            }
        });

        const result = await chat.sendMessage({ message });
        return result.text;
    } catch (e) {
        console.error("Chat failed", e);
        return "我现在无法连接到全球经济数据库，请稍后再试。";
    }
}