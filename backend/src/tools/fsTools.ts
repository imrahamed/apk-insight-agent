import { Tool } from "@langchain/core/tools";
import { readFile, readdir } from "fs/promises";

// A tool to read the contents of a file
export class ReadFileTool extends Tool {
  name = "readFile";
  description = "Reads the contents of a file.";

  constructor() {
    super();
  }

  protected async _call(filepath: string): Promise<string> {
    try {
      const content = await readFile(filepath, "utf-8");
      return content;
    } catch (error: any) {
      return `Error reading file: ${error.message}`;
    }
  }
}

// A tool to list the contents of a directory
export class ListDirTool extends Tool {
  name = "listDir";
  description = "Lists the contents of a directory.";

  constructor() {
    super();
  }

  protected async _call(dir: string): Promise<string> {
    try {
      const files = await readdir(dir);
      return files.join("\n");
    } catch (error: any) {
      return `Error listing directory: ${error.message}`;
    }
  }
}
