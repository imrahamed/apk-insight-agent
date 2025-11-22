import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

export class GoogleAIEmbeddings extends GoogleGenerativeAIEmbeddings {
  constructor() {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GOOGLE_API_KEY is required for Google AI embeddings. Please set it in your environment.",
      );
    }

    super({
      model: "embedding-001",
      apiKey,
    });
  }
}
