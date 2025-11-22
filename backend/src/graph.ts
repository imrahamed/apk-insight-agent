
import { StateGraph, END, START } from "@langchain/langgraph";
import { AgentStateAnnotation, AgentState } from "./state.js";
import { decompilationNode } from "./nodes/decompilationNode.js";
import { triageNode } from "./nodes/triageNode.js";
import { vectorStoreNode } from "./nodes/vectorStoreNode.js";
import { codeAnalysisNode } from "./nodes/codeAnalysisNode.js";
import { sensitiveInfoNode } from "./nodes/sensitiveInfoNode.js";
import { synthesisNode } from "./nodes/synthesisNode.js";

const afterSensitiveInfo = (state: AgentState) => {
  // After scanning for sensitive info, decide if we should run code analysis
  if (state.sensitiveFiles && state.sensitiveFiles.length > 0) {
    return "vectorStoreStep"; // Sensitive files found, proceed to vector store and analysis
  }
  return "synthesisStep"; // No sensitive files or no plan to analyze, skip to synthesis
};

// After decompilation decide whether to run triage or skip to synthesis when decompilation failed
const afterDecompile = (state: AgentState) => {
  return state.errorMessage ? "synthesisStep" : "triage";
};

const workflow = new StateGraph(AgentStateAnnotation)
  // Add the nodes to the graph
  .addNode("decompile", decompilationNode)
  .addNode("triage", triageNode)
  .addNode("vectorStoreStep", vectorStoreNode)
  .addNode("codeAnalysis", codeAnalysisNode)
  .addNode("sensitiveInfo", sensitiveInfoNode)
  .addNode("synthesisStep", synthesisNode)
  .addEdge(START, "decompile")
  .addConditionalEdges("decompile", afterDecompile)
  .addEdge("triage", "sensitiveInfo")
  .addConditionalEdges("sensitiveInfo", afterSensitiveInfo)
  .addEdge("vectorStoreStep", "codeAnalysis")
  .addEdge("codeAnalysis", "synthesisStep")
  .addEdge("synthesisStep", END);

// Compile the graph
export const app = workflow.compile();
