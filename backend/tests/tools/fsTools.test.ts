import { ReadFileTool, ListDirTool } from "../../src/tools/fsTools.js";
import { writeFile, rm, mkdir, readdir } from "fs/promises";
import { join } from "path";

// Test suite for fsTools
describe("fsTools", () => {
  // Test the ReadFileTool
  describe("ReadFileTool", () => {
    const testFile = "test.txt";
    const testContent = "hello world";

    beforeAll(async () => {
      await writeFile(testFile, testContent);
    });

    afterAll(async () => {
      await rm(testFile);
    });

    it("should read a file successfully", async () => {
      const tool = new ReadFileTool();
      const content = await tool.call(testFile);
      expect(content).toBe(testContent);
    });

    it("should return an error for a non-existent file", async () => {
      const tool = new ReadFileTool();
      const content = await tool.call("non-existent-file.txt");
      expect(content).toContain("Error reading file");
    });
  });

  // Test the ListDirTool
  describe("ListDirTool", () => {
    const testDir = "test-dir";
    const testFiles = ["file1.txt", "file2.txt"];

    beforeAll(async () => {
      await mkdir(testDir);
      for (const file of testFiles) {
        await writeFile(join(testDir, file), "");
      }
    });

    afterAll(async () => {
      await rm(testDir, { recursive: true, force: true });
    });

    it("should list the contents of a directory", async () => {
      const tool = new ListDirTool();
      const content = await tool.call(testDir);
      expect(content).toBe(testFiles.join("\n"));
    });

    it("should return an error for a non-existent directory", async () => {
      const tool = new ListDirTool();
      const content = await tool.call("non-existent-dir");
      expect(content).toContain("Error listing directory");
    });
  });
});
