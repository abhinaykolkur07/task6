import Groq from "groq-sdk";
import "dotenv/config";

const apiKey = process.env.GROQ_API_KEY;
if (!apiKey) {
  console.warn(
    "[groq] WARNING: GROQ_API_KEY is not set. Get a free key at https://console.groq.com/keys and put it in backend/.env"
  );
}

export const groq = new Groq({ apiKey });

export const MODEL_GENERATE = process.env.GROQ_MODEL_GENERATE || "llama-3.3-70b-versatile";
export const MODEL_GRADE = process.env.GROQ_MODEL_GRADE || "llama-3.1-8b-instant";

/**
 * Calls Groq's chat completion endpoint in JSON mode and parses the result.
 * Groq's free tier supports OpenAI-compatible `response_format: { type: "json_object" }`
 * (there is no `json_schema` mode yet on Groq, so we enforce the schema via the
 * prompt + a runtime zod validation step in the caller).
 */
export async function groqJson(params: {
  model: string;
  system: string;
  user: string;
  temperature?: number;
}): Promise<unknown> {
  const completion = await groq.chat.completions.create({
    model: params.model,
    temperature: params.temperature ?? 0.4,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: params.system },
      { role: "user", content: params.user },
    ],
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error("Groq returned an empty response");

  try {
    return JSON.parse(content);
  } catch (err) {
    throw new Error(`Groq did not return valid JSON: ${content.slice(0, 300)}`);
  }
}
