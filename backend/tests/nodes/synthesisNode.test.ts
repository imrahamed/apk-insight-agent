import { jest } from "@jest/globals";
import { FakeListChatModel } from "@langchain/core/utils/testing";

const chatGoogleGenerativeAIMock = jest.fn().mockImplementation(() => {
  return new FakeListChatModel({
    responses: ["No vulnerabilities found"],
  });
});

await jest.unstable_mockModule("@langchain/google-genai", () => ({
  ChatGoogleGenerativeAI: chatGoogleGenerativeAIMock,
}));

const { synthesisNode } = await import("../../src/nodes/synthesisNode.js");

describe("synthesisNode", () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it("should return a synthesis", async () => {
    const state = {
      triageResult: {
        highRiskComponents: false,
        analysis: "No high-risk components found.",
      },
      codeVulnerabilities: [],
      nativeCodeAnalysis: "No suspicious strings found",
      synthesis: "",
    };
    const result = await synthesisNode(state as any);
    expect(result.synthesis).toBeDefined();
    expect(result.synthesis).toBe("No vulnerabilities found");
  });

  it("should return an error message on failure", async () => {
    chatGoogleGenerativeAIMock.mockImplementationOnce(() => {
      throw new Error("Test error");
    });
    const state = {
      triageResult: {
        highRiskComponents: false,
        analysis: "No high-risk components found.",
      },
      codeVulnerabilities: [],
      nativeCodeAnalysis: "No suspicious strings found",
      synthesis: "",
    };
    const result = await synthesisNode(state as any);
    expect(result.errorMessage).toBeDefined();
    expect(result.errorMessage).toContain("Error in synthesisNode");
  });
});
