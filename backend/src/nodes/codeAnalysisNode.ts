
import { AgentState, CodeVulnerability } from "../state.js";
import { codeAnalysisPrompt } from "../prompts/codeAnalysisPrompts.js";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { writeToReportFile } from "../reporting/reporting.js";
import { StringOutputParser } from "@langchain/core/output_parsers";
import {
  RunnableSequence,
  RunnableMap,
} from "@langchain/core/runnables";
import { formatDocumentsAsString } from "@langchain/classic/util/document";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";

// The two parallel RAG chains
const tasks = [
  "SMS Theft",
  "Malicious Network Usage",
];

// Code analysis node to run the RAG chains in parallel
export const codeAnalysisNode = async (
  state: AgentState,
): Promise<Partial<AgentState>> => {
  try {
    if (!state.vectorStore) {
      console.warn("[CodeAnalysis] Skipping automated RAG scan; vector store unavailable.");
      const fallbackMessage =
        state.decompilationWarning ??
        "Vector store was unavailable, so automated code analysis was skipped.";
      const skippedResults: CodeVulnerability[] = tasks.map((task) => ({
        task,
        vulnerability: `Code analysis skipped: ${fallbackMessage}`,
      }));

      return {
        codeVulnerabilities: skippedResults,
      };
    }

    console.log("[CodeAnalysis] Starting parallel RAG chains for code analysis.");
    const vectorStore: MemoryVectorStore = state.vectorStore;
    const retriever = vectorStore.asRetriever();

    const llm = new ChatGoogleGenerativeAI({
      model: "gemini-2.5-pro",
      temperature: 0.8,
      apiKey: process.env.GOOGLE_API_KEY,
    });

    const contextRunnable = RunnableSequence.from([
      (input: { task: string }) => input.task,
      retriever,
      (docs: any) => formatDocumentsAsString(docs),
    ]);

    const inputMapper = RunnableMap.from({
      context: contextRunnable,
      question: (input: { task: string }) => input.task,
      task: (input: { task: string }) => input.task,
    });

    const ragChain = RunnableSequence.from([
      inputMapper,
      codeAnalysisPrompt,
      llm,
      new StringOutputParser(),
    ]);

    console.log(`[CodeAnalysis] Invoking ${tasks.length} RAG chains in parallel for tasks: ${tasks.join(", ")}`);
    const results = await Promise.all(
      tasks.map((task) => {
        console.log(`[CodeAnalysis] Starting RAG chain for task: ${task}`);
        return ragChain.invoke({
          task,
        });
      }),
    );
    console.log("[CodeAnalysis] All RAG chains completed successfully.");
    const codeVulnerabilities: CodeVulnerability[] = results.map(
      (result, index) => ({
        task: tasks[index],
        vulnerability: result,
      }),
    );

    console.log("[CodeAnalysis] Completed code review tasks.");

    if (state.reportDir) {
      console.log(`[CodeAnalysis] Writing analysis to report file in: ${state.reportDir}`);
      const reportContent = `\n\n## Code Analysis\n\n${codeVulnerabilities.map((v) => `### ${v.task}\n\n${v.vulnerability}`).join("\n\n")}\n`;
      writeToReportFile(state.reportDir, "code_analysis.md", reportContent);
    }

    return {
      codeVulnerabilities,
    };
  } catch (error: any) {
    console.error("[CodeAnalysis] Failure: " + error.message);
    return {
      errorMessage: `Error in codeAnalysisNode: ${error.message}`,
    };
  }
};
