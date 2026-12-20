import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.use(express.json({ limit: '25mb' }));

function extractGeminiError(err: unknown): { status: number; message: string } {
  if (err && typeof err === 'object') {
    const anyErr = err as { status?: number; code?: number; message?: string };
    const status =
      typeof anyErr.status === 'number'
        ? anyErr.status
        : typeof anyErr.code === 'number' && anyErr.code >= 400 && anyErr.code < 600
          ? anyErr.code
          : 500;
    return {
      status,
      message: anyErr.message || 'Upstream Gemini request failed.',
    };
  }
  return { status: 500, message: String(err || 'Unknown server error') };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'kypria-realty-crm' });
});

app.post('/api/properties/translate', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(400).json({ error: 'GEMINI_API_KEY is not configured in server secrets.' });
    }

    const { title, description, targetLang } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length === 0) {
      return res.status(400).json({ error: 'Property title is required.' });
    }

    const langLabel = targetLang === 'el' ? 'Greek (Ελληνικά, Cyprus real estate terminology)' : 'English (Cyprus real estate terminology)';

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: `Translate the following Cyprus real estate listing into natural, high-end ${langLabel}.\nTitle: ${title.slice(0, 160)}\nDescription: ${typeof description === 'string' ? description.slice(0, 1500) : ''}`,
      system_instruction:
        'You are a bilingual Greek and English Cyprus real estate copywriter. Keep translations concise, accurate to Cyprus property terms (Title Deeds / Τίτλος Ιδιοκτησίας, Covered Area / Καλυμμένοι Χώροι), and within 160 characters for title and 1500 characters for description.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            translatedTitle: { type: 'string' },
            translatedDescription: { type: 'string' },
          },
          required: ['translatedTitle', 'translatedDescription'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    return res.json(parsed);
  } catch (err) {
    const { status, message } = extractGeminiError(err);
    return res.status(status).json({ error: message });
  }
});

app.post('/api/reel/plan', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(400).json({ error: 'GEMINI_API_KEY is not configured in server secrets.' });
    }

    const {
      propertyTitle,
      district,
      area,
      priceEur,
      bedrooms,
      coveredSqm,
      titleDeedsStatus,
      language,
      grade,
      aspectRatio,
      images,
    } = req.body ?? {};

    if (!Array.isArray(images) || images.length === 0 || images.length > 6) {
      return res.status(400).json({ error: 'Provide between 1 and 6 property images.' });
    }

    const contentBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    for (const img of images) {
      if (
        img &&
        typeof img.dataBase64 === 'string' &&
        typeof img.mimeType === 'string' &&
        img.mimeType.startsWith('image/')
      ) {
        contentBlocks.push({
          type: 'image',
          mime_type: img.mimeType,
          data: img.dataBase64,
        });
      }
    }

    if (contentBlocks.length === 0) {
      return res.status(400).json({ error: 'No valid image payloads were provided.' });
    }

    const promptText = `Analyze these ${contentBlocks.length} Cyprus real estate photographs in order (index 0 to ${contentBlocks.length - 1}) and direct a realistic architectural video reel.
Property Details:
- Title: ${String(propertyTitle || 'Cyprus Luxury Residence').slice(0, 160)}
- District & Area: ${String(district || 'Limassol')}, ${String(area || 'Coastal')}
- Price: EUR ${Number(priceEur || 0).toLocaleString('en-US')}
- Specs: ${Number(bedrooms || 0)} bedrooms, ${Number(coveredSqm || 0)} sqm covered
- Title Deeds: ${String(titleDeedsStatus || 'ready')}
- Preferred Output Mode: ${String(language || 'bilingual')}
- Color Grade: ${String(grade || 'mediterranean_gold')}
- Aspect Ratio: ${String(aspectRatio || '9:16')}

For each image index (0..${contentBlocks.length - 1}), inspect the actual architectural elements visible in the photo and output:
- cameraMotion: one of "zoom_in", "zoom_out", "pan_left", "pan_right", "dolly_up", "diagonal_drift"
- focusX: horizontal focal point 0.25 to 0.75
- focusY: vertical focal point 0.25 to 0.75
- zoomStart: number between 1.0 and 1.18
- zoomEnd: number between 1.04 and 1.24
- durationSec: number between 3.2 and 4.8
- subtitleEn: concise 4-8 word architectural caption in English
- subtitleEl: concise 4-8 word architectural caption in Greek
- architecturalNote: brief observation about what is visible in that image

Also provide luxury bilingual reel copy:
- headlineEn (max 8 words)
- headlineEl (max 8 words in Greek)
- captionEn (social media post caption with 3 hashtags)
- captionEl (Greek social media post caption with 3 hashtags)
- voiceoverEn (natural 15-second spoken narrator script in English)
- voiceoverEl (natural 15-second spoken narrator script in Greek)`;

    contentBlocks.push({ type: 'text', text: promptText });

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: contentBlocks,
      system_instruction:
        'You are a luxury architectural cinematographer specializing in Cyprus Mediterranean real estate video reels. Return strictly valid JSON matching the schema.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headlineEn: { type: 'string' },
            headlineEl: { type: 'string' },
            captionEn: { type: 'string' },
            captionEl: { type: 'string' },
            voiceoverEn: { type: 'string' },
            voiceoverEl: { type: 'string' },
            scenes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  index: { type: 'integer' },
                  cameraMotion: {
                    type: 'string',
                    enum: ['zoom_in', 'zoom_out', 'pan_left', 'pan_right', 'dolly_up', 'diagonal_drift'],
                  },
                  focusX: { type: 'number' },
                  focusY: { type: 'number' },
                  zoomStart: { type: 'number' },
                  zoomEnd: { type: 'number' },
                  durationSec: { type: 'number' },
                  subtitleEn: { type: 'string' },
                  subtitleEl: { type: 'string' },
                  architecturalNote: { type: 'string' },
                },
                required: [
                  'index',
                  'cameraMotion',
                  'focusX',
                  'focusY',
                  'zoomStart',
                  'zoomEnd',
                  'durationSec',
                  'subtitleEn',
                  'subtitleEl',
                  'architecturalNote',
                ],
              },
            },
          },
          required: ['headlineEn', 'headlineEl', 'captionEn', 'captionEl', 'voiceoverEn', 'voiceoverEl', 'scenes'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    return res.json(parsed);
  } catch (err) {
    const { status, message } = extractGeminiError(err);
    return res.status(status).json({ error: message });
  }
});

app.post('/api/reel/voiceover', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(400).json({ error: 'GEMINI_API_KEY is not configured in server secrets.' });
    }

    const { text, language } = req.body ?? {};
    if (typeof text !== 'string' || text.trim().length < 5) {
      return res.status(400).json({ error: 'Voiceover script text is required.' });
    }

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: text.slice(0, 1200),
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Warm, poised luxury architectural real estate narrator',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: language === 'el' ? 'el-GR' : 'en-US',
            voice: 'Kore',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return res.status(502).json({ error: 'Voiceover generation returned no audio payload.' });
    }

    return res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
    });
  } catch (err) {
    const { status, message } = extractGeminiError(err);
    return res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Kypria Realty CRM server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
