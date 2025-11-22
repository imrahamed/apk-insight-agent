import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { synthesisPrompt } from "../prompts/codeAnalysisPrompts.js";
import { readFromReportFile, writeToReportFile } from "../reporting/reporting.js";
import { AgentState } from "../state.js";

// The final "CISO" node to synthesize all findings
export const synthesisNode = async (
  state: AgentState
): Promise<Partial<AgentState>> => {
  try {
    // If there was an error, just return the error message
    if (state.errorMessage) {
      console.warn("[Synthesis] Halting early due to upstream error.");
      return {
        synthesis: `An error occurred during the analysis: ${state.errorMessage}`,
      };
    }

    console.log("[Synthesis] Starting final synthesis of all analysis findings.");
    console.log("[Synthesis] Preparing data for the language model.");

    let triageReport = "";
    let codeAnalysisReport = "";
    let sensitiveInfoReport = "";
    let smsAnalysisReport = "";

    if (state.reportDir) {
      try {
        triageReport = readFromReportFile(
          state.reportDir,
          "triage_analysis.md"
        );
      } catch (e) {
        console.warn("[Synthesis] Could not read triage report.");
      }
      try {
        codeAnalysisReport = readFromReportFile(
          state.reportDir,
          "code_analysis.md"
        );
      } catch (e) {
        console.warn("[Synthesis] Could not read code analysis report.");
      }
      try {
        sensitiveInfoReport = readFromReportFile(
          state.reportDir,
          "sensitive_info_analysis.md"
        );
      } catch (e) {
        console.warn("[Synthesis] Could not read sensitive info report.");
      }
    }

    const llm = new ChatGoogleGenerativeAI({
      model: "gemini-2.5-pro",
      temperature: 0.8,
      apiKey: process.env.GOOGLE_API_KEY,
    });
    const chain = synthesisPrompt.pipe(llm).pipe(new StringOutputParser());

    const synthesis = await chain.invoke({
      triage: triageReport,
      code: codeAnalysisReport,
      sms: smsAnalysisReport,
    });
    console.log("[Synthesis] Language model invocation complete.");
    console.log("[Synthesis] Final incident narrative ready.");

    if (state.reportDir) {
      console.log(`[Synthesis] Writing final report to: ${state.reportDir}`);
      const finalReport = `# Security Analysis Report\n\n## Triage Analysis\n\n${triageReport}\n\n## Code Analysis\n\n${codeAnalysisReport}\n\n## Sensitive Information Analysis\n\n${sensitiveInfoReport}\n\n## Synthesis\n\n${synthesis}\n`;
      writeToReportFile(state.reportDir, "final_report.md", finalReport);
    }

    return {
      synthesis,
    };
  } catch (error: any) {
    console.error("[Synthesis] Failure: " + error.message);
    return {
      errorMessage: `Error in synthesisNode: ${error.message}`,
    };
  }
};
