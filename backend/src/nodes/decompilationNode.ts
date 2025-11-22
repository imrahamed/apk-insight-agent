
import { AgentState } from "../state.js";
import { ShellTool } from "../tools/shellTool.js";
import { join } from "path";
import { mkdir, access } from "fs/promises";
import { constants } from "fs";
import { createReportDirectory } from "../reporting/reporting.js";

// Decompilation node to run JADX via Docker
export const decompilationNode = async (
  state: AgentState,
): Promise<Partial<AgentState>> => {
  const shellTool = new ShellTool();
  const { apkPath, outputDir } = state;
  const reportDir = createReportDirectory();

  // Check if the output directory and manifest already exist
  const expectedManifest = join(outputDir, "resources", "AndroidManifest.xml");
  try {
    await access(expectedManifest, constants.F_OK);
    console.log("[Decompile] Output directory and manifest already exist. Skipping decompilation.");
    return {
      reportDir,
      decompiledDir: outputDir,
      manifestPath: expectedManifest,
    };
  } catch (e) {
    // If the manifest doesn't exist, proceed with decompilation
    console.log("[Decompile] Decompiled output not found. Proceeding with decompilation.");
  }

  try {
    console.log("[Decompile] Preparing workspace at " + outputDir);
    await mkdir(outputDir, { recursive: true });

    const containerApkPath = "/samples/app.apk";
    const containerOutputPath = "/samples/output";
    const command = `docker run --rm -v ${apkPath}:${containerApkPath} -v ${outputDir}:${containerOutputPath} cincan/jadx ${containerApkPath} -d ${containerOutputPath}`;

    console.log("[Decompile] Launching JADX container...");
    console.log("[Decompile] Command: " + command);

    const result = await shellTool.call(command);
    console.log("[Decompile] JADX output:\n" + result);
    if (result.includes("Error")) {
      const expectedManifest = join(outputDir, "resources", "AndroidManifest.xml");
      try {
        await access(expectedManifest, constants.F_OK);
        const warning = `JADX reported errors but manifest was produced at ${expectedManifest}. Proceeding with partial decompilation.`;
        console.warn("[Decompile] Warning: " + warning);
        return {
          reportDir,
          decompiledDir: outputDir,
          manifestPath: expectedManifest,
          decompilationWarning: warning,
        };
      } catch (e) {
        return {
          reportDir,
          decompiledDir: outputDir,
          manifestPath: expectedManifest,
          errorMessage: `JADX failed and manifest not found: ${result}`,
        };
      }
    }

    console.log("[Decompile] Decompiled sources stored in " + outputDir);
    console.log("[Decompile] Manifest expected at " + join(outputDir, "resources", "AndroidManifest.xml"));
    // Update the state with the path to the decompiled source
    return {
      reportDir,
      decompiledDir: outputDir,
      manifestPath: join(outputDir, "resources", "AndroidManifest.xml"),
    };
  } catch (error: any) {
    console.error("[Decompile] Failure: " + error.message);
    // Even on exceptions, check for a partially produced manifest and continue with a warning if present
    const expectedManifest = join(outputDir, "resources", "AndroidManifest.xml");
    try {
      await access(expectedManifest, constants.F_OK);
      const warning = `Decompilation threw an exception but manifest exists at ${expectedManifest}. Proceeding with partial results.`;
      console.warn("[Decompile] Warning: " + warning);
      return {
        reportDir,
        decompiledDir: outputDir,
        manifestPath: expectedManifest,
        decompilationWarning: warning,
      };
    } catch (e) {
      return {
        reportDir,
        errorMessage: `Error in decompilationNode: ${error.message}`,
      };
    }
  }
};
