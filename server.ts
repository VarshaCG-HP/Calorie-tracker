import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Health Check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // API Route: Parse food text transcription with Gemini
  app.post('/api/parse-food', async (req, res) => {
    const { text, defaultCategory } = req.body;

    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Text prompt is required.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured in environment variables. Please set it in Settings > Secrets.',
      });
      return;
    }

    try {
      // Lazy initialization of GoogleGenAI client to avoid crashes on startup if key is missing
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: `Parse this spoken food intake text: "${text}".
If a category like Breakfast, Lunch, Dinner, or Snack is implied, use it. Otherwise, use "${defaultCategory || 'Breakfast'}" as a default.
Estimate realistic nutritional values (calories, protein, carbs, fat in grams) and serving size based on standard food guides.`,
        config: {
          responseMimeType: 'application/json',
          systemInstruction: 'You are an advanced nutrition assistant. Extract food items spoken by the user and accurately estimate their nutritional content. Ensure values are mathematically coherent (e.g. 1g protein = 4 kcal, 1g carb = 4 kcal, 1g fat = 9 kcal, approximately). Return structured JSON matching the requested schema.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: {
                      type: Type.STRING,
                      description: 'Detailed name of the food item (e.g. "Oatmeal with Honey", "Scrambled Eggs")',
                    },
                    calories: {
                      type: Type.INTEGER,
                      description: 'Caloric value in kcal (must be >= 0)',
                    },
                    protein: {
                      type: Type.NUMBER,
                      description: 'Protein content in grams (must be >= 0)',
                    },
                    carbs: {
                      type: Type.NUMBER,
                      description: 'Carbohydrate content in grams (must be >= 0)',
                    },
                    fat: {
                      type: Type.NUMBER,
                      description: 'Fat content in grams (must be >= 0)',
                    },
                    servingSize: {
                      type: Type.STRING,
                      description: 'The unit and details of serving (e.g. "1 bowl", "2 large", "100g")',
                    },
                    servingAmount: {
                      type: Type.NUMBER,
                      description: 'The amount/multiplier of the servingSize (usually 1.0)',
                    },
                    category: {
                      type: Type.STRING,
                      description: 'Meal category. Must be exactly one of: "Breakfast", "Lunch", "Dinner", "Snack"',
                    },
                  },
                  required: ['name', 'calories', 'protein', 'carbs', 'fat', 'servingSize', 'servingAmount', 'category'],
                },
                description: 'List of parsed food items found in the transcription.',
              },
            },
            required: ['items'],
          },
        },
      });

      const resultText = response.text;
      if (!resultText) {
        throw new Error('Empty response received from Gemini.');
      }

      const parsedData = JSON.parse(resultText.trim());
      res.json(parsedData);
    } catch (error: any) {
      console.error('Error parsing food intake:', error);
      res.status(500).json({ error: error.message || 'Failed to parse food intake with Gemini.' });
    }
  });

  // Vite development middleware vs Static Production files
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
