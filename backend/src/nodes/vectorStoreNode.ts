import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { AgentState } from "../state.js";
import { CodeLoaderTool } from "../tools/codeLoaderTool.js";
import { LocalEmbeddings } from "../tools/localEmbeddings.js";
import type { Embeddings } from "@langchain/core/embeddings";

const appendWarning = (existing: string | undefined, next: string): string => {
  return existing ? `${existing}\n${next}` : next;
};

const createVectorStore = async (documents: any[], embeddings: Embeddings) => {
  return MemoryVectorStore.fromDocuments(documents, embeddings);
};

// Node to load and split the code into a vector store
export const vectorStoreNode = async (
  state: AgentState
): Promise<Partial<AgentState>> => {
  try {
    const codeLoaderTool = new CodeLoaderTool();
    console.log(
      "[VectorStore] Harvesting decompiled sources to build the knowledge base..."
    );
    const documents = await codeLoaderTool.call(
      JSON.stringify({
        dir: state.decompiledDir!,
        packageName: state.triageResult?.packageName,
        files: state.sensitiveFiles,
      })
    );

    // If `state.sensitiveFiles` is provided, ensure we only keep documents
    // that correspond to those file paths (robust to path separators).
    let filteredDocuments = documents;
    console.log(state.sensitiveFiles?.length)
    if (state.sensitiveFiles && state.sensitiveFiles.length > 0) {
      const normalize = (s: string) => s.replace(/\\/g, "/");
      const targets = state.sensitiveFiles.map((f: string) => normalize(f));
      filteredDocuments = (documents || []).filter((d: any) => {
        const src = normalize(d?.metadata?.source ?? "");
        return targets.some((t) => src.endsWith(t));
      });
      console.log(
        `[VectorStore] Filtered to ${filteredDocuments.length} sensitive document(s).`
      );
    }

    let warning: string | undefined;

    let vectorStore: MemoryVectorStore;
    console.log("[VectorStore] Generating local embeddings...");
    vectorStore = await createVectorStore(filteredDocuments, new LocalEmbeddings());
    console.log("[VectorStore] Vector store ready with local embeddings.");

    if (filteredDocuments.length === 0) {
      warning = appendWarning(
        warning,
        "No Java sources were loaded. Code analysis will run without context."
      );
    }

    const result: Partial<AgentState> = {
      vectorStore,
      ...(warning
        ? {
            decompilationWarning: appendWarning(
              state.decompilationWarning,
              warning
            ),
          }
        : {}),
    };
    console.log(
      "[VectorStore] Stored " +
        (filteredDocuments ? filteredDocuments.length : 0) +
        " document(s) for downstream analysis."
    );
    if (warning) {
      console.log("[VectorStore] Warning noted: " + warning);
    }
    return result;
  } catch (error: any) {
    const warning = `Vector store creation failed due to: ${error.message}`;
    console.warn("[VectorStore] " + warning);
    return {
      decompilationWarning: appendWarning(state.decompilationWarning, warning),
    };
  }
};
