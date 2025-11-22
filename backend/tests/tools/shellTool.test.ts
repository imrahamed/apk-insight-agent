import { ShellTool } from "../../src/tools/shellTool.js";

// Test suite for shellTool
describe("shellTool", () => {
  it("should execute a shell command successfully", async () => {
    const tool = new ShellTool();
    const result = await tool.call("echo hello world");
    expect(result.trim()).toBe("hello world");
  });

  it("should return an error for a failed command", async () => {
    const tool = new ShellTool();
    const result = await tool.call("non-existent-command");
    expect(result).toContain("Error executing command");
  });
});
