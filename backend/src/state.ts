
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { Annotation } from "@langchain/langgraph";

// The findings from a single RAG chain
export interface CodeVulnerability {
  task: string;
  vulnerability: string;
}

// Reducer for the codeVulnerabilities channel
export const concatVulnerabilities = (
  a: CodeVulnerability[],
  b: CodeVulnerability[],
): CodeVulnerability[] => {
  return a.concat(b);
};

export const AgentStateAnnotation = Annotation.Root({
  reportDir: Annotation<string | undefined>(),
  apkPath: Annotation<string>(),
  outputDir: Annotation<string>(),
  decompiledDir: Annotation<string | undefined>(),
  manifestPath: Annotation<string | undefined>(),
  decompilationWarning: Annotation<string | undefined>(),
  triageResult: Annotation<{
    packageName?: string;
    highRiskComponents: boolean;
    analysis: string;
    suspiciousPermissions?: string[];
    smsReceiverFiles?: string[];
  } | undefined>(),
  codeVulnerabilities: Annotation<CodeVulnerability[]>({
    reducer: concatVulnerabilities,
    default: (): CodeVulnerability[] => [],
  }),
  nativeCodeAnalysis: Annotation<string | undefined>(),
  synthesis: Annotation<string | undefined>(),
  errorMessage: Annotation<string | undefined>(),
  vectorStore: Annotation<MemoryVectorStore | undefined>(),
  runCodeAnalysis: Annotation<boolean>(),
  runSensitiveInfo: Annotation<boolean>(),
  runSmsAnalysis: Annotation<boolean>(),
  sensitiveFiles: Annotation<string[] | undefined>(),
});

export type AgentState = typeof AgentStateAnnotation.State;
