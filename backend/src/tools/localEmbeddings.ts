import { Embeddings } from "@langchain/core/embeddings";

/**
 * Lightweight, dependency-free embeddings implementation.
 * Falls back to simple hashed term-frequency vectors so we can still build a retriever
 * when Ollama embeddings are unavailable (e.g. fetch failures).
 */
export class LocalEmbeddings extends Embeddings {
  constructor(private readonly dimensions = 256) {
    super({});
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    return texts.map((text) => this.embed(text));
  }

  async embedQuery(text: string): Promise<number[]> {
    return this.embed(text);
  }

  private embed(text: string): number[] {
    const vector = new Array(this.dimensions).fill(0);

    for (let i = 0; i < text.length; i++) {
      const codePoint = text.charCodeAt(i);
      const index = codePoint % this.dimensions;
      vector[index] += 1;
    }

    const norm =
      Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;

    return vector.map((value) => value / norm);
  }
}
