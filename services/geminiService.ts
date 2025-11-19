import { GoogleGenAI, Type } from "@google/genai";
import { WordData } from '../types';

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateGameWord = async (length: number): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a random, common, simple English word that has exactly ${length} letters. It should be a noun or a verb.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            word: {
              type: Type.STRING,
              description: `A common English word with exactly ${length} letters.`,
            },
          },
          required: ["word"],
        },
        temperature: 1.0, // High temperature for variety
      },
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("Empty response from Gemini");
    }

    const data = JSON.parse(jsonText) as WordData;
    return data.word.toUpperCase();
  } catch (error) {
    console.error("Error generating word:", error);
    // Fallback words in case of API failure, just to keep the game playable
    const fallbacks: Record<number, string[]> = {
      3: ["CAT", "DOG", "SUN"],
      4: ["LION", "BIRD", "ROSE", "BOOK"],
      5: ["APPLE", "GRAPE", "SMILE"],
      6: ["FLOWER", "PLANET", "FRIEND"]
    };
    const fallbackList = fallbacks[length] || ["GAME"];
    return fallbackList[Math.floor(Math.random() * fallbackList.length)];
  }
};

export const validateWord = async (word: string): Promise<boolean> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Check if "${word}" is a valid English word found in a standard dictionary. Answer with JSON { "isValid": boolean }`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValid: {
              type: Type.BOOLEAN,
            },
          },
          required: ["isValid"],
        },
      },
    });

    const jsonText = response.text;
    if (!jsonText) return false;
    
    const data = JSON.parse(jsonText);
    return !!data.isValid;
  } catch (error) {
    console.error("Error validating word:", error);
    return false; 
  }
};