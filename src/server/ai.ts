import { GoogleGenAI, Type } from '@google/genai';

let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn('GEMINI_API_KEY environment variable is missing.');
    }
    aiClient = new GoogleGenAI({ apiKey: key || '' });
  }
  return aiClient;
}

const DEFAULT_MODEL = 'gemini-2.5-flash';
const TIMEOUT_MS = 8000;

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>(resolve => setTimeout(() => resolve(fallback), ms))
  ]);
}

export async function classifyIssue(base64Image: string, description?: string) {
  const fallback = { category: 'OTHER', severity: 3, confidence: 0, rationale: 'Fallback due to classification error or timeout' };
  
  const work = async () => {
    try {
      if (!process.env.GEMINI_API_KEY) {
          // Fallback mock using keyword analysis
          const text = (description || '').toLowerCase();
          let cat = 'OTHER';
          if (text.includes('pothole') || text.includes('road')) cat = 'POTHOLE';
          else if (text.includes('leak') || text.includes('water')) cat = 'LEAK';
          else if (text.includes('light') || text.includes('dark')) cat = 'STREETLIGHT';
          else if (text.includes('trash') || text.includes('waste') || text.includes('garbage')) cat = 'WASTE';
          
          return { category: cat, severity: 3, confidence: 0.85, rationale: 'Mocked classification due to missing API key.' };
      }
      const ai = getAI();
      const prompt = `You are an image classifier for civic infrastructure issues. Given an image and optional description, return ONLY valid JSON matching this schema: {category: one of POTHOLE|LEAK|STREETLIGHT|WASTE|OTHER, severity: integer 1-5, confidence: float 0-1, rationale: string max 20 words}. No prose outside JSON.\n\nDescription provided: ${description || 'None'}`;
      
      // We send base64 data to the model
      // Remove data:image/*;base64, prefix if present
      const inlineData = base64Image ? {
          mimeType: base64Image.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+).*,.*/)?.[1] || 'image/jpeg',
          data: base64Image.replace(/^data:image\/\w+;base64,/, "")
      } : null;
      
      const parts: any[] = [{ text: prompt }];
      if (inlineData) {
          parts.push({ inlineData });
      }

      const response = await ai.models.generateContent({
          model: DEFAULT_MODEL,
          contents: parts,
          config: {
              responseMimeType: 'application/json',
              responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                      category: { type: Type.STRING, enum: ['POTHOLE', 'LEAK', 'STREETLIGHT', 'WASTE', 'OTHER'] },
                      severity: { type: Type.INTEGER, description: '1-5 scale' },
                      confidence: { type: Type.NUMBER, description: '0.0-1.0 scale' },
                      rationale: { type: Type.STRING, description: 'Max 20 words' }
                  },
                  required: ['category', 'severity', 'confidence', 'rationale']
              }
          }
      });

      const text = response.text;
      if (!text) throw new Error('No output from Gemini');
      
      return JSON.parse(text.replace(/```json/gi, '').replace(/```/g, '').trim());
    } catch (error) {
      console.error('Classification error:', error);
      return fallback;
    }
  };

  return withTimeout(work(), TIMEOUT_MS, fallback);
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const fallback: number[] = [];
  const work = async () => {
    try {
      if (!process.env.GEMINI_API_KEY) {
          // Deterministic mock embedding to allow cosine similarity to function predictably without an API key
          if (!text) return Array(768).fill(0);
          const vector = Array(768).fill(0);
          for (let i = 0; i < text.length; i++) {
              vector[i % 768] += text.charCodeAt(i) / 255.0;
          }
          return vector;
      }
      const ai = getAI();
      const response = await ai.models.embedContent({
        model: 'text-embedding-004',
        contents: [text]
      });
      return response.embeddings?.[0]?.values || [];
    } catch (err) {
      console.error('Embedding error:', err);
      return fallback;
    }
  };
  return withTimeout(work(), TIMEOUT_MS, fallback);
}

function cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (!vecA.length || !vecB.length) return 0;
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function findSimilarIssueWithEmbeddings(newEmbedding: number[], candidates: {id: string, embedding?: number[]}[]): Promise<string | null> {
    if (newEmbedding.length === 0 || candidates.length === 0) return null;

    let bestMatchId: string | null = null;
    let bestSimilarity = 0;

    for (const candidate of candidates) {
        if (!candidate.embedding || candidate.embedding.length === 0) continue;
        const sim = cosineSimilarity(newEmbedding, candidate.embedding);
        if (sim > 0.75 && sim > bestSimilarity) {
            bestSimilarity = sim;
            bestMatchId = candidate.id;
        }
    }

    return bestMatchId;
}

export async function generateNarratorStatus(category: string, oldStatus: string, newStatus: string): Promise<string> {
    const fallback = `Issue status changed from ${oldStatus} to ${newStatus}.`;
    const work = async () => {
        try {
            if (!process.env.GEMINI_API_KEY) {
                return `Citizen update: The ${category} report has transitioned from ${oldStatus} to ${newStatus}.`;
            }
            const ai = getAI();
            const prompt = `Write ONE sentence, citizen-facing, neutral tone, announcing this status change for a ${category} issue: ${oldStatus} -> ${newStatus}. No JSON, plain text only, max 25 words.`;
            const response = await ai.models.generateContent({
                model: DEFAULT_MODEL,
                contents: prompt
            });
            return response.text?.trim() || fallback;
        } catch (err) {
            console.error('Narrator error:', err);
            return fallback;
        }
    };
    return withTimeout(work(), TIMEOUT_MS, fallback);
}

export async function getPredictiveRiskTier2(county: number, category: string, windowDays: number): Promise<{riskLevel: 'LOW'|'MEDIUM'|'HIGH', rationale: string}> {
    const fallback: {riskLevel: 'LOW'|'MEDIUM'|'HIGH', rationale: string} = { riskLevel: 'LOW', rationale: 'Unable to analyze risk pattern due to system error.' };
    const work = async () => {
        try {
            if (!process.env.GEMINI_API_KEY) {
                // Provide a realistic mock if API key is missing to not break UI
                if (county >= 3) return { riskLevel: 'HIGH', rationale: `Frequent ${category} infrastructure degradation observed locally.` };
                if (county > 1) return { riskLevel: 'MEDIUM', rationale: 'Repeated reports suggest an emerging pattern.' };
                return { riskLevel: 'LOW', rationale: 'Isolated incident within normal parameters.' };
            }

            const ai = getAI();
            const prompt = `Given ${county} reports of category ${category} in this zone over ${windowDays} days, return ONLY JSON: {"riskLevel": "LOW"|"MEDIUM"|"HIGH", "rationale": "string max 25 words"}.`;
            const response = await ai.models.generateContent({
                model: DEFAULT_MODEL,
                contents: prompt,
                config: {
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            riskLevel: { type: Type.STRING, enum: ['LOW', 'MEDIUM', 'HIGH'] },
                            rationale: { type: Type.STRING }
                        },
                        required: ['riskLevel', 'rationale']
                    }
                }
            });
            
            const text = response.text;
            if (!text) throw new Error("Empty response");
            return JSON.parse(text.replace(/```json/gi, '').replace(/```/g, '').trim());
        } catch (err) {
            console.error('Predictive Tier 2 error', err);
            return fallback;
        }
    };
    return withTimeout(work(), TIMEOUT_MS, fallback);
}

