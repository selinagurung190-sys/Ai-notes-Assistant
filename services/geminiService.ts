
import { GoogleGenAI, Type } from "@google/genai";
import { Note } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });
const model = ai.models;

const flash = 'gemini-2.5-flash';

export const getAiInsights = async (text: string): Promise<{ summary: string; tags: string[]; mood: string }> => {
  if (!text.trim()) {
    return { summary: '', tags: [], mood: 'Unknown' };
  }
  const prompt = `Analyze the following note content. Provide a concise one-sentence summary, 3-5 relevant tags, and detect the mood (Positive, Reflective, Stressed, Neutral, Creative, Productive).
  
  Note: "${text}"
  
  Respond in a JSON object with the keys "summary", "tags", and "mood".`;

  try {
    const response = await model.generateContent({
      model: flash,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            mood: { type: Type.STRING },
          },
        },
      },
    });
    
    const jsonString = response.text.trim();
    const result = JSON.parse(jsonString);
    return {
        summary: result.summary || '',
        tags: result.tags || [],
        mood: result.mood || 'Unknown'
    };
  } catch (error) {
    console.error("Error getting AI insights:", error);
    return { summary: "Could not generate summary.", tags: [], mood: 'Unknown' };
  }
};

export const getTextFromImage = async (base64Image: string, mimeType: string): Promise<string> => {
    const imagePart = {
      inlineData: {
        data: base64Image,
        mimeType: mimeType,
      },
    };
    const textPart = { text: "Extract all text from this image. If no text is present, return an empty string." };

    try {
        const response = await model.generateContent({
            model: flash,
            contents: { parts: [imagePart, textPart] },
        });
        return response.text;
    } catch(error) {
        console.error("Error getting text from image:", error);
        return "Error extracting text from image.";
    }
};

export const getChatbotResponse = async (query: string, notes: Note[]): Promise<string> => {
  const notesContext = notes.map(note => `Note (ID: ${note.id}, Title: "${note.title}"): \n${note.content}\n---`).join('\n');
  
  const prompt = `You are an AI assistant for a notes app. The user has the following notes:\n\n${notesContext}\n\nBased on these notes, answer the user's question: "${query}"\n\nYour answer should be helpful and directly reference the notes if possible. If you can't answer based on the notes, say so.`;

  try {
    const response = await model.generateContent({
      model: flash,
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error getting chatbot response:", error);
    return "Sorry, I encountered an error while processing your request.";
  }
};
