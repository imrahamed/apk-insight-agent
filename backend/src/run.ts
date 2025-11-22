import "dotenv/config";
import { app } from "./graph.js";
import { resolve } from "path";

async function runScan() {
  const apkPath = resolve(process.env.APK_PATH ?? "./test.apk");
  const outputDir = resolve(process.env.OUTPUT_DIR ?? "./decompiled_output");

  const initialState = {
    apkPath,
    outputDir,
  };

  console.log("[Agent] Starting Android security storyline...");
  console.log("[Agent] APK source: " + apkPath);
  console.log("[Agent] Output directory: " + outputDir);
  const result = await app.invoke(initialState);

  console.log("[Agent] Scan complete. Final report:");
  console.log(result.synthesis);
}

runScan();