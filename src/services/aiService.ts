import { GoogleGenAI } from "@google/genai";
import { GridNode, AppWeather } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getTacticalRouteBrief(
  origin: { lat: number; lng: number } | null,
  destination: GridNode | null,
  alerts: any[],
  locations: GridNode[],
  weather: AppWeather,
  isFloodProne: boolean
) {
  if (!destination || !origin) return "Awaiting mission parameters...";

  const prompt = `
    You are an AI Traffic Intelligence Officer for Chennai Smart Connect. 
    Analyze the following data and provide a concise, tactical 3-sentence travel brief.
    
    DESTINATION: ${destination.name} (${destination.type})
    FLOOD RISK: ${isFloodProne ? 'HIGH (Historical Flood Zone)' : 'Normal'}
    WEATHER: ${weather.status} (${weather.temperature}°C)
    MONSOON MODE: ${weather.monsoonMode ? 'ACTIVE' : 'INACTIVE'}
    CURRENT ALERTS: ${alerts.map(a => `${a.type}: ${a.description}`).join(' | ') || 'None'}
    NEARBY NODES: ${locations.slice(0, 5).map(l => `${l.name} (${l.type}, ${l.crowd} crowd)`).join(' | ')}
    
    RULES:
    1. Be brief and professional.
    2. Focus on "friction" (traffic, crowd, parking, water logging).
    3. If MONSOON MODE is ACTIVE, strongly prioritize METRO over BUS or PARKING if feasible.
    4. If DESTINATION is in a HIGH FLOOD RISK zone and it's rainy/stormy, warn the user explicitly.
    5. Suggest a smart alternative if the destination is crowded or flood-at-risk.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text || "Tactical data unavailable.";
  } catch (error) {
    console.error("AI Brief Error:", error);
    return "Error retrieving tactical intelligence. Sector offline.";
  }
}
