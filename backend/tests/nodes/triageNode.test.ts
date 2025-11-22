import { jest } from "@jest/globals";
import { triageNode } from "../../src/nodes/triageNode.js";
import { ReadFileTool } from "../../src/tools/fsTools.js";
import { FakeListChatModel } from "@langchain/core/utils/testing";

jest.mock("@langchain/google-genai", () => ({
  ChatGoogleGenerativeAI: jest.fn().mockImplementation(() => {
    return new FakeListChatModel({
      responses: ["No vulnerabilities found"],
    });
  }),
}));

describe("triageNode", () => {
  let spy: ReturnType<typeof jest.spyOn>;

  beforeEach(() => {
    spy = jest.spyOn(ReadFileTool.prototype, "call");
  });

  afterEach(() => {
    spy.mockRestore();
  });

  it("should return a triage result", async () => {
    spy.mockResolvedValue(`
      <manifest>
        <application>
          <activity android:name="MainActivity" android:exported="true" />
        </application>
      </manifest>
    `);
    const state = {
      manifestPath: "AndroidManifest.xml",
      codeVulnerabilities: [],
    };
    const result = await triageNode(state as any);
    expect(result.triageResult).toBeDefined();
    expect(result.triageResult?.highRiskComponents).toBe(true);
    expect(result.triageResult?.analysis).toContain("MainActivity");
  });

  it("should return an error message on failure", async () => {
    spy.mockRejectedValue(new Error("File not found"));
    const state = {
      manifestPath: "AndroidManifest.xml",
      codeVulnerabilities: [],
    };
    const result = await triageNode(state as any);
    expect(result.errorMessage).toBeDefined();
    expect(result.errorMessage).toContain("Error in triageNode");
  });
});
