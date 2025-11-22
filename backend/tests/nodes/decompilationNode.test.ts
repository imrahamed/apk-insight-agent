import { jest } from "@jest/globals";
import { decompilationNode } from "../../src/nodes/decompilationNode.js";
import { ShellTool } from "../../src/tools/shellTool.js";
import { mkdtemp } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";

describe("decompilationNode", () => {
  let outputDir: string;
  let spy: ReturnType<typeof jest.spyOn>;

  beforeEach(async () => {
    outputDir = await mkdtemp(join(tmpdir(), "test-"));
    spy = jest.spyOn(ShellTool.prototype, "call");
  });

  afterEach(() => {
    spy.mockRestore();
  });

  it("should return the paths to the decompiled source and manifest", async () => {
    spy.mockResolvedValue("Success");
    const state = {
      apkPath: "/path/to/app.apk",
      outputDir,
      codeVulnerabilities: [],
    };
    const result = await decompilationNode(state as any);
    expect(result.decompiledDir).toBe(outputDir);
    expect(result.manifestPath).toBe(
      join(outputDir, "resources/AndroidManifest.xml"),
    );
  });

  it("should return an error message on failure", async () => {
    spy.mockResolvedValue("Error: JADX failed");
    const state = {
      apkPath: "/path/to/app.apk",
      outputDir,
      codeVulnerabilities: [],
    };
    const result = await decompilationNode(state as any);
    expect(result.errorMessage).toBeDefined();
    expect(result.errorMessage).toContain("Error: JADX failed");
  });
});
