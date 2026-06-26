import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Type } from '@google/genai';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { text, defaultCategory } = req.body;

  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: 'Text prompt is required.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY is not configured. Please set it in Vercel project settings under Environment Variables.',
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Parse this spoken food intake text: "${text}".
If a category like Breakfast, Lunch, Dinner, or Snack is implied, use it. Otherwise, use "${defaultCategory || 'Breakfast'}" as a default.
Estimate realistic nutritional values (calories, protein, carbs, fat in grams) and serving size based on standard food guides.`,
      config: {
        responseMimeType: 'application/json',
        systemInstruction:
          'You are an advanced nutrition assistant. Extract food items spoken by the user and accurately estimate their nutritional content. Ensure values are mathematically coherent (e.g. 1g protein = 4 kcal, 1g carb = 4 kcal, 1g fat = 9 kcal, approximately). Return structured JSON matching the requested schema.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  calories: { type: Type.INTEGER },
                  protein: { type: Type.NUMBER },
                  carbs: { type: Type.NUMBER },
                  fat: { type: Type.NUMBER },
                  servingSize: { type: Type.STRING },
                  servingAmount: { type: Type.NUMBER },
                  category: { type: Type.STRING },
                },
                required: ['name', 'calories', 'protein', 'carbs', 'fat', 'servingSize', 'servingAmount', 'category'],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const resultText = response.text;
    if (!resultText) throw new Error('Empty response received from Gemini.');

    return res.json(JSON.parse(resultText.trim()));
  } catch (error: any) {
    console.error('Error parsing food intake:', error);
    return res.status(500).json({ error: error.message || 'Failed to parse food intake with Gemini.' });
  }
}
