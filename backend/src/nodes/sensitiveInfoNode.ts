
import { AgentState } from "../state.js";
import { writeToReportFile } from "../reporting/reporting.js";
import { glob } from "glob";
import { readFile } from "fs/promises";
import { join } from "path";

const sensitiveContentPatterns = [
  /(content:\/\/\/sms|SmsManager|Telephony\.Sms|sendTextMessage|getAllMessagesFromIcc)/i, // SMS related
  /(Landroid\/telephony\/SmsManager;->sendTextMessage)/i, // Smali signature for sending SMS
  /retrofit2\.Retrofit|okhttp3\.OkHttpClient|HttpURLConnection|HttpClient/i, // External API libraries
  /(api|client)\.execute|Call\.enqueue/i, // API call execution
];

export const sensitiveInfoNode = async (state: AgentState) => {
  if (!state.reportDir || !state.decompiledDir || !state.triageResult?.packageName) {
    throw new Error("Missing required state for sensitive info analysis.");
  }

  console.log("[SensitiveInfo] Starting sensitive information analysis.");
  const reportContent = "## Sensitive Information Analysis\n\n";

  const packagePath = state.triageResult.packageName.replace(/\./g, "/");
  const searchPath = join(state.decompiledDir, "sources", packagePath);
  console.log(`[SensitiveInfo] Scanning for sensitive information in: ${searchPath}`);

  const findings: string[] = [];
  const sensitiveFiles = new Set<string>();
  const foundInFile = new Set<string>();

  const files = await glob(`**/*`, { cwd: searchPath, nodir: true });
  console.log(`[SensitiveInfo] Found ${files.length} files to scan.`);

  // Scan for sensitive content
  console.log("[SensitiveInfo] Scanning file contents for sensitive patterns...");
  for (const file of files) {
    const filePath = join(searchPath, file);
    try {
      const content = await readFile(filePath, "utf-8");
      for (const pattern of sensitiveContentPatterns) {
        const match = content.match(pattern);
        if (match) {
            const finding = `- Found potentially sensitive content in ${file}: ${match[0]}`;
            if(!foundInFile.has(finding)){
              findings.push(finding);
              sensitiveFiles.add(file);
              foundInFile.add(finding);
            }
        }
      }
    } catch (error) {
      // Ignore read errors for binary files, etc.
    }
  }
  console.log("[SensitiveInfo] Content scan complete.");

  if (findings.length > 0) {
    console.log(`[SensitiveInfo] Found ${findings.length} potential sensitive items.`);
    writeToReportFile(state.reportDir, "sensitive_info_analysis.md", reportContent + findings.join("\n") + "\n");
  } else {
    console.log("[SensitiveInfo] No sensitive information found.");
    writeToReportFile(state.reportDir, "sensitive_info_analysis.md", reportContent + "No sensitive information found in this scan.\n");
  }

  return {
    ...state,
    sensitiveFiles: Array.from(sensitiveFiles),
  };
};
