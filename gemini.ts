import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface ExtractedExpense {
  description: string;
  amount: number;
  current_installment: number | null;
  total_installments: number | null;
}

const extractionPrompt = `
  Analise os dados fornecidos (imagens ou texto) de faturas de cartão de crédito.
  Extraia todas as despesas listadas.
  Para cada despesa, forneça:
  - A descrição (nome do estabelecimento/compra).
  - O valor (apenas o número, usando ponto como separador decimal).
  - Se for uma compra parcelada, extraia a parcela atual e o total de parcelas (ex: 1/10 -> atual: 1, total: 10).
  - Se não for parcelada, deixe a parcela atual e total como null.
  Ignore pagamentos de fatura, juros, multas, ou totais, foque apenas nas compras individuais.
`;

const schemaConfig = {
  responseMimeType: "application/json",
  responseSchema: {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        description: {
          type: Type.STRING,
          description: "A descrição da compra.",
        },
        amount: {
          type: Type.NUMBER,
          description: "O valor da compra.",
        },
        current_installment: {
          type: Type.NUMBER,
          description: "A parcela atual (se houver).",
        },
        total_installments: {
          type: Type.NUMBER,
          description: "O total de parcelas (se houver).",
        },
      },
      required: ["description", "amount"],
    },
  },
};

export async function extractExpensesFromImages(images: string[]): Promise<ExtractedExpense[]> {
  const parts = images.map((base64Image) => {
    // Remove the data:image/jpeg;base64, part
    const base64Data = base64Image.split(',')[1];
    const mimeType = base64Image.split(';')[0].split(':')[1];
    return {
      inlineData: {
        data: base64Data,
        mimeType: mimeType,
      },
    };
  });

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts: [...parts, { text: extractionPrompt }] },
    config: schemaConfig as any,
  });

  const jsonStr = response.text?.trim() || "[]";
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error("Failed to parse Gemini response:", e);
    return [];
  }
}

export async function extractExpensesFromText(text: string): Promise<ExtractedExpense[]> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts: [{ text: text }, { text: extractionPrompt }] },
    config: schemaConfig as any,
  });

  const jsonStr = response.text?.trim() || "[]";
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error("Failed to parse Gemini response:", e);
    return [];
  }
}
