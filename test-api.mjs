import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function test() {
  try {
    const responseStream = await ai.models.generateContentStream({
        model: 'gemini-1.5-flash',
        contents: 'Hello',
    });
    for await (const chunk of responseStream) {
      console.log(chunk.text);
    }
  } catch (e) {
    console.error("1.5 flash failed:", e.message);
  }

  try {
    const responseStream2 = await ai.models.generateContentStream({
        model: 'gemini-2.5-flash',
        contents: 'Hello',
    });
    for await (const chunk of responseStream2) {
      console.log(chunk.text);
    }
  } catch (e) {
    console.error("2.5 flash failed:", e.message);
  }
}

test();
