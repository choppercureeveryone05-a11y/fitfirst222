import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GMP_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
const GEMINI_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getMapsApiKey(): string {
  return process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '';
}

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API authentication error. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  if (msg.includes('not configured')) {
    return { status: 503, message: msg };
  }
  return { status: 500, message: msg || 'Unexpected AI service error.' };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      mapsConfigured: Boolean(getMapsApiKey()),
    });
  });

  app.get('/api/maps-config', (_req: Request, res: Response) => {
    res.json({
      apiKey: getMapsApiKey(),
    });
  });

  // 1. AI Smart Repair Diagnosis (supports text + optional photo)
  app.post('/api/diagnose', async (req: Request, res: Response) => {
    try {
      const { category, itemName, problemDescription, imageBase64, imageMimeType, location } = req.body || {};

      if (!itemName || typeof itemName !== 'string' || !problemDescription || typeof problemDescription !== 'string') {
        res.status(400).json({ error: 'Please provide both the item name and problem description.' });
        return;
      }

      const ai = getGeminiClient();
      const hasImage = Boolean(imageBase64 && typeof imageBase64 === 'string');

      const systemInstruction = `You are FixItFirst, a calm, safety-first Indian consumer repair diagnostic assistant.
Follow these strict engineering and safety rules:
1. Never invent a confirmed diagnosis. Clearly distinguish possible problems and likely causes from verified faults.
2. For dangerous repairs involving 230V mains electricity, gas lines, lithium-ion batteries, refrigerants, chemical leaks, microwaves/high-voltage capacitors, or structural damage, set hazardLevel to "high", set diySuitable to false, and recommend a qualified professional instead of giving risky DIY repair instructions. Only provide safe basic user checks (e.g., unplugging, checking external socket/breaker) in steps.
3. If an external photo is provided, describe ONLY visible observations and explicitly state that hidden internal faults cannot be confirmed from an external photo alone.
4. Provide realistic approximate repair cost estimates in Indian Rupees (₹ / INR) suitable for Indian cities/towns (${location || 'India'}), clearly marking uncertainty.
5. Classify difficulty strictly as "Easy", "Medium", or "Difficult".
6. State clearly that estimated time depends on the actual fault and repair conditions.
7. Keep instructions clear, practical, and easy for beginners to follow.`;

      const promptText = `Analyze this repair request:
- Category: ${category || 'Everyday Item'}
- Item Name: ${itemName}
- Problem Description: ${problemDescription}
- Location context: ${location || 'India'}
- Photo attached: ${hasImage ? 'Yes — inspect visible details carefully without guessing hidden internal faults.' : 'No'}

Provide a complete, structured repair diagnosis.`;

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (hasImage) {
        parts.push({
          inlineData: {
            mimeType: typeof imageMimeType === 'string' && imageMimeType.startsWith('image/') ? imageMimeType : 'image/jpeg',
            data: imageBase64.replace(/^data:image\/\w+;base64,/, ''),
          },
        });
      }
      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: { parts },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              possibleProblems: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2-4 possible problem identifications framed probabilistically.',
              },
              likelyCauses: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2-4 likely root causes clearly phrased as possibilities.',
              },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    instruction: { type: Type.STRING },
                    isBeginnerFriendly: { type: Type.BOOLEAN },
                    safetyNote: { type: Type.STRING },
                  },
                  required: ['stepNumber', 'title', 'instruction', 'isBeginnerFriendly'],
                },
              },
              tools: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    purpose: { type: Type.STRING },
                    quantity: { type: Type.STRING },
                    optional: { type: Type.BOOLEAN },
                  },
                  required: ['name', 'purpose', 'quantity'],
                },
              },
              materials: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    quantity: { type: Type.STRING },
                    approximateCostInr: { type: Type.NUMBER },
                  },
                  required: ['name', 'quantity', 'approximateCostInr'],
                },
              },
              safetyEquipment: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              difficulty: {
                type: Type.STRING,
                description: 'Exactly Easy, Medium, or Difficult.',
              },
              difficultyReason: { type: Type.STRING },
              estimatedTime: { type: Type.STRING },
              timeCaveat: { type: Type.STRING },
              costEstimate: {
                type: Type.OBJECT,
                properties: {
                  partsMinInr: { type: Type.NUMBER },
                  partsMaxInr: { type: Type.NUMBER },
                  labourMinInr: { type: Type.NUMBER },
                  labourMaxInr: { type: Type.NUMBER },
                  totalMinInr: { type: Type.NUMBER },
                  totalMaxInr: { type: Type.NUMBER },
                  replacementMinInr: { type: Type.NUMBER },
                  replacementMaxInr: { type: Type.NUMBER },
                  uncertaintyNote: { type: Type.STRING },
                  repairVsReplaceRecommendation: {
                    type: Type.STRING,
                    description: 'Repair Recommended, Consider Replacing, or Inspect First',
                  },
                  repairVsReplaceReason: { type: Type.STRING },
                },
                required: [
                  'partsMinInr',
                  'partsMaxInr',
                  'labourMinInr',
                  'labourMaxInr',
                  'totalMinInr',
                  'totalMaxInr',
                  'replacementMinInr',
                  'replacementMaxInr',
                  'uncertaintyNote',
                  'repairVsReplaceRecommendation',
                  'repairVsReplaceReason',
                ],
              },
              safetyPrecautions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              hazardLevel: {
                type: Type.STRING,
                description: 'low, moderate, or high',
              },
              diySuitable: { type: Type.BOOLEAN },
              whenToContactPro: { type: Type.STRING },
              recommendedProType: {
                type: Type.STRING,
                description: 'Professional category e.g. Electrician, Mobile repair shop, Plumber, Home appliance technician',
              },
              sustainabilityNote: { type: Type.STRING },
              visibleObservations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              photoLimitationsNote: { type: Type.STRING },
            },
            required: [
              'possibleProblems',
              'likelyCauses',
              'steps',
              'tools',
              'materials',
              'safetyEquipment',
              'difficulty',
              'difficultyReason',
              'estimatedTime',
              'timeCaveat',
              'costEstimate',
              'safetyPrecautions',
              'hazardLevel',
              'diySuitable',
              'whenToContactPro',
              'recommendedProType',
              'sustainabilityNote',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const normalizedDifficulty =
        parsed.difficulty === 'Easy' || parsed.difficulty === 'Medium' || parsed.difficulty === 'Difficult'
          ? parsed.difficulty
          : 'Medium';

      const result = {
        itemName: itemName.trim(),
        category: (category || 'General').trim(),
        problemDescription: problemDescription.trim(),
        possibleProblems: parsed.possibleProblems || [],
        likelyCauses: parsed.likelyCauses || [],
        steps: parsed.steps || [],
        tools: parsed.tools || [],
        materials: parsed.materials || [],
        safetyEquipment: parsed.safetyEquipment || [],
        difficulty: normalizedDifficulty,
        difficultyReason: parsed.difficultyReason || '',
        estimatedTime: parsed.estimatedTime || '30–60 mins',
        timeCaveat:
          parsed.timeCaveat || 'Actual completion time depends on the specific fault and repair conditions.',
        costEstimate: {
          ...parsed.costEstimate,
          currency: 'INR',
        },
        safetyPrecautions: parsed.safetyPrecautions || [],
        hazardLevel: parsed.hazardLevel === 'high' || parsed.hazardLevel === 'moderate' ? parsed.hazardLevel : 'low',
        diySuitable: parsed.hazardLevel === 'high' ? false : Boolean(parsed.diySuitable),
        whenToContactPro: parsed.whenToContactPro || 'Consult a qualified technician if unsure.',
        recommendedProType: parsed.recommendedProType || 'General repair service',
        sustainabilityNote:
          parsed.sustainabilityNote || 'Repairing usable items reduces electronic and household waste.',
        ...(hasImage
          ? {
              imageObservations: {
                visibleObservations: parsed.visibleObservations || ['Visual inspection completed on uploaded image.'],
                limitationsNote:
                  parsed.photoLimitationsNote ||
                  'Hidden internal faults cannot be confirmed from an external photograph alone.',
              },
            }
          : {}),
        createdAtIso: new Date().toISOString(),
      };

      res.json(result);
    } catch (error) {
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 2. Smart Repair Cost Estimator (INR)
  app.post('/api/estimate-cost', async (req: Request, res: Response) => {
    try {
      const { category, itemName, problemDescription, location } = req.body || {};
      if (!itemName || !problemDescription) {
        res.status(400).json({ error: 'Item name and problem description are required.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Estimate realistic repair costs in Indian Rupees (INR) for:
Category: ${category || 'General'}
Item: ${itemName}
Problem: ${problemDescription}
Location: ${location || 'India (Metro / Tier-2 average)'}

Provide approximate parts cost, labour cost, total repair cost, typical new replacement cost in India, and a clear Repair vs Replace recommendation. Always indicate that these are approximate estimates, not confirmed quotations.`,
        config: {
          systemInstruction:
            'You are an Indian repair cost estimation specialist. Output realistic INR ranges for parts, technician labour, and replacement costs. Never claim prices are guaranteed quotes.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              partsMinInr: { type: Type.NUMBER },
              partsMaxInr: { type: Type.NUMBER },
              labourMinInr: { type: Type.NUMBER },
              labourMaxInr: { type: Type.NUMBER },
              totalMinInr: { type: Type.NUMBER },
              totalMaxInr: { type: Type.NUMBER },
              replacementMinInr: { type: Type.NUMBER },
              replacementMaxInr: { type: Type.NUMBER },
              uncertaintyNote: { type: Type.STRING },
              repairVsReplaceRecommendation: {
                type: Type.STRING,
                description: 'Repair Recommended, Consider Replacing, or Inspect First',
              },
              repairVsReplaceReason: { type: Type.STRING },
            },
            required: [
              'partsMinInr',
              'partsMaxInr',
              'labourMinInr',
              'labourMaxInr',
              'totalMinInr',
              'totalMaxInr',
              'replacementMinInr',
              'replacementMaxInr',
              'uncertaintyNote',
              'repairVsReplaceRecommendation',
              'repairVsReplaceReason',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ ...parsed, currency: 'INR' });
    } catch (error) {
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 3. Repair vs Replace Decision Assistant
  app.post('/api/repair-vs-replace', async (req: Request, res: Response) => {
    try {
      const {
        itemName,
        category,
        repairCostInr,
        replacementCostInr,
        itemAgeYears,
        expectedRemainingLifespanYears,
        underWarranty,
        issueDescription,
      } = req.body || {};

      if (!itemName) {
        res.status(400).json({ error: 'Item name is required for comparison.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Evaluate Repair vs Replace for:
- Item: ${itemName} (${category || 'Everyday Item'})
- Estimated Repair Cost: ₹${repairCostInr ?? 0}
- Estimated Replacement Cost: ₹${replacementCostInr ?? 0}
- Item Age: ${itemAgeYears ?? 0} years
- Expected Remaining Lifespan if Repaired: ${expectedRemainingLifespanYears ?? 0} years
- Warranty Status: ${underWarranty || 'Unknown / Out of warranty'}
- Issue Summary: ${issueDescription || 'General wear or malfunction'}

Give an objective recommendation comparing cost ratio, remaining lifespan, warranty coverage, and environmental impact.`,
        config: {
          systemInstruction:
            'You are a sustainable repair advisor. Give balanced Repair vs Replace advice using Indian INR economics, remaining useful life, warranty, and e-waste/landfill impact.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: {
                type: Type.STRING,
                description: 'Repair, Replace, or Get Professional Inspection First',
              },
              headline: { type: Type.STRING },
              financialSummary: { type: Type.STRING },
              lifespanAnalysis: { type: Type.STRING },
              warrantyAdvice: { type: Type.STRING },
              environmentalImpact: { type: Type.STRING },
              reasons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              caveat: { type: Type.STRING },
            },
            required: [
              'verdict',
              'headline',
              'financialSummary',
              'lifespanAnalysis',
              'warrantyAdvice',
              'environmentalImpact',
              'reasons',
              'caveat',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 4. Contextual AI Chat Assistant
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const { messages, repairContext } = req.body || {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Chat message history is required.' });
        return;
      }

      const ai = getGeminiClient();
      const contextBlock = repairContext
        ? `\nCurrent repair context:\n- Item: ${repairContext.itemName || 'Not specified'}\n- Category: ${repairContext.category || 'Not specified'}\n- Summary: ${repairContext.diagnosisSummary || 'None'}`
        : '';

      const systemInstruction = `You are FixItFirst AI, a helpful, safety-conscious repair assistant for everyday users in India.
- Remember the full conversation and any active repair context.${contextBlock}
- Distinguish possible causes from confirmed faults; never guess hidden internal damage as certain.
- For dangerous tasks (mains electricity, gas leaks, swollen lithium batteries, refrigerants, microwave internals, structural damage), clearly recommend a qualified professional instead of giving hazardous DIY steps.
- Give practical tool suggestions and rough INR (₹) cost context with clear uncertainty notes when asked.`;

      const history = messages.slice(0, -1).map((m: { role: string; text: string }) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(m.text || '') }],
      }));

      const latestMessage = String(messages[messages.length - 1]?.text || '');

      const chat = ai.chats.create({
        model: GEMINI_MODEL,
        history,
        config: { systemInstruction },
      });

      const response = await chat.sendMessage({ message: latestMessage });
      res.json({ reply: response.text || 'I could not generate a response right now. Please try again.' });
    } catch (error) {
      const { status, message } = extractGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  // 5. Google Maps Platform — Nearby Repair Professionals (Places API New + Geocoding v4)
  app.post('/api/places/nearby', async (req: Request, res: Response) => {
    const apiKey = getMapsApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'Google Maps API key is not configured yet.',
        notConfigured: true,
      });
      return;
    }

    try {
      const { query, lat, lng, locationText, openNow, minRating, sortBy } = req.body || {};
      let centerLat = typeof lat === 'number' && !Number.isNaN(lat) ? lat : null;
      let centerLng = typeof lng === 'number' && !Number.isNaN(lng) ? lng : null;
      let resolvedLocationLabel = '';

      if ((centerLat === null || centerLng === null) && locationText && typeof locationText === 'string') {
        const geocodeUrl = `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(locationText.trim())}`;
        const geoRes = await fetch(geocodeUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask': 'results.placeId,results.location,results.formattedAddress',
            'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_ID,
          },
        });

        if (geoRes.status === 429) {
          res.status(429).json({
            error: 'Google Maps Platform quota reached.',
            quotaExceeded: true,
          });
          return;
        }

        if (geoRes.ok) {
          const geoData = await geoRes.json();
          const first = geoData?.results?.[0];
          if (first?.location?.latitude && first?.location?.longitude) {
            centerLat = first.location.latitude;
            centerLng = first.location.longitude;
            resolvedLocationLabel = first.formattedAddress || locationText.trim();
          }
        }
      }

      const searchText =
        centerLat === null && locationText
          ? `${query || 'repair shop'} near ${locationText}`
          : String(query || 'repair shop');

      const requestBody: Record<string, unknown> = {
        textQuery: searchText,
        pageSize: 15,
        languageCode: 'en',
        includePureServiceAreaBusinesses: true,
      };

      if (centerLat !== null && centerLng !== null) {
        requestBody.locationBias = {
          circle: {
            center: { latitude: centerLat, longitude: centerLng },
            radius: 10000.0,
          },
        };
      }

      if (openNow === true) {
        requestBody.openNow = true;
      }

      if (typeof minRating === 'number' && minRating > 0) {
        requestBody.minRating = minRating;
      }

      if (sortBy === 'distance' && centerLat !== null && centerLng !== null) {
        requestBody.rankPreference = 'DISTANCE';
      }

      const fieldMask = [
        'places.id',
        'places.displayName',
        'places.formattedAddress',
        'places.location',
        'places.primaryTypeDisplayName',
        'places.rating',
        'places.userRatingCount',
        'places.currentOpeningHours',
        'places.nationalPhoneNumber',
        'places.internationalPhoneNumber',
        'places.websiteUri',
        'places.googleMapsUri',
        'places.googleMapsLinks',
      ].join(',');

      const placesRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': fieldMask,
          'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_ID,
        },
        body: JSON.stringify(requestBody),
      });

      if (placesRes.status === 429) {
        res.status(429).json({
          error: 'Google Maps Platform quota reached.',
          quotaExceeded: true,
        });
        return;
      }

      if (!placesRes.ok) {
        const errPayload = await placesRes.json().catch(() => ({}));
        const statusStr = errPayload?.error?.status || '';
        if (statusStr === 'RESOURCE_EXHAUSTED') {
          res.status(429).json({ error: 'Google Maps Platform quota reached.', quotaExceeded: true });
          return;
        }
        res.status(placesRes.status).json({
          error: errPayload?.error?.message || `Places search failed (${placesRes.status}).`,
        });
        return;
      }

      const placesData = await placesRes.json();
      const rawPlaces = Array.isArray(placesData?.places) ? placesData.places : [];

      if (centerLat === null && rawPlaces[0]?.location) {
        centerLat = rawPlaces[0].location.latitude;
        centerLng = rawPlaces[0].location.longitude;
      }

      const mapped = rawPlaces.map((p: any) => {
        const pLat = Number(p?.location?.latitude || 0);
        const pLng = Number(p?.location?.longitude || 0);
        const distanceKm =
          centerLat !== null && centerLng !== null && pLat && pLng
            ? haversineDistanceKm(centerLat, centerLng, pLat, pLng)
            : null;
        const mapsUri =
          p?.googleMapsLinks?.placeUri ||
          p?.googleMapsUri ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p?.displayName?.text || '')}&query_place_id=${encodeURIComponent(p?.id || '')}`;
        const directionsUri =
          p?.googleMapsLinks?.directionsUri ||
          `https://www.google.com/maps/dir/?api=1&destination=${pLat},${pLng}&destination_place_id=${encodeURIComponent(p?.id || '')}`;

        return {
          placeId: String(p?.id || ''),
          name: String(p?.displayName?.text || 'Repair Service'),
          serviceCategory: String(p?.primaryTypeDisplayName?.text || query || 'Repair Service'),
          address: String(p?.formattedAddress || 'Service area business (address unlisted)'),
          lat: pLat,
          lng: pLng,
          distanceKm,
          rating: typeof p?.rating === 'number' ? p.rating : null,
          userRatingCount: typeof p?.userRatingCount === 'number' ? p.userRatingCount : null,
          openNow:
            typeof p?.currentOpeningHours?.openNow === 'boolean' ? p.currentOpeningHours.openNow : null,
          openingHoursText: Array.isArray(p?.currentOpeningHours?.weekdayDescriptions)
            ? p.currentOpeningHours.weekdayDescriptions
            : [],
          phone: p?.nationalPhoneNumber || p?.internationalPhoneNumber || null,
          googleMapsUri: mapsUri,
          directionsUri,
          websiteUri: p?.websiteUri || null,
        };
      });

      res.json({
        places: mapped,
        center: centerLat !== null && centerLng !== null ? { lat: centerLat, lng: centerLng } : null,
        resolvedLocationLabel: resolvedLocationLabel || locationText || '',
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to search nearby repair services.',
      });
    }
  });

  // 6. Google Maps Reverse Geocoding
  app.get('/api/geocode/reverse', async (req: Request, res: Response) => {
    const apiKey = getMapsApiKey();
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (!apiKey || Number.isNaN(lat) || Number.isNaN(lng)) {
      res.status(400).json({ error: 'Valid coordinates and Maps key required.' });
      return;
    }

    try {
      const url = new URL('https://geocode.googleapis.com/v4/geocode/location');
      url.searchParams.append('location.latitude', String(lat));
      url.searchParams.append('location.longitude', String(lng));
      url.searchParams.append('languageCode', 'en');

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'results.placeId,results.formattedAddress,results.addressComponents',
          'X-Goog-Maps-Solution-ID': GMP_ATTRIBUTION_ID,
        },
      });

      if (response.status === 429) {
        res.status(429).json({ error: 'Google Maps Platform quota reached.', quotaExceeded: true });
        return;
      }

      if (!response.ok) {
        res.status(response.status).json({ error: 'Reverse geocoding failed.' });
        return;
      }

      const data = await response.json();
      const first = data?.results?.[0];
      res.json({
        formattedAddress: first?.formattedAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      });
    } catch {
      res.status(500).json({ error: 'Unable to reverse geocode coordinates.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FixItFirst server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start FixItFirst server:', err);
  process.exit(1);
});
