
import { Tool } from "@langchain/core/tools";
import { glob } from "glob";
import { readFile } from "fs/promises";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/classic/text_splitter";
import { join } from "path";

// A tool for loading and splitting all Java files in a directory
export class CodeLoaderTool extends Tool {
  name = "codeLoader";
  description = "Loads all .java files from a directory and splits them into documents.";

  constructor() {
    super();
  }

  protected async _call(jsonInput: string): Promise<Document[]> {
    const { dir, packageName, files } = JSON.parse(jsonInput);
    let filePaths: string[];

    if (files && files.length > 0) {
      const packagePath = packageName ? packageName.replace(/\./g, "/") : "";
      const searchPath = join(dir, "sources", packagePath);
      filePaths = files.map((f: string) => join(searchPath, f));
    } else {
      const packagePath = packageName ? packageName.replace(/\./g, "/") : "**";
      const pattern = `sources/${packagePath}/**/*.java`;
      filePaths = await glob(pattern, { cwd: dir, absolute: true });
    }

    const documents: Document[] = [];

    for (const filePath of filePaths) {
      try {
        const content = await readFile(filePath, "utf-8");
        documents.push(
          new Document({
            pageContent: content,
            metadata: {
              source: filePath,
            },
          }),
        );
      } catch (error: any) {
        console.warn(`Skipping ${filePath} due to read error: ${error.message}`);
      }
    }

    if (documents.length === 0) {
      return [];
    }

    const splitter = await RecursiveCharacterTextSplitter.fromLanguage("java", {
      chunkSize: 1000,
      chunkOverlap: 200,
    });

    return splitter.splitDocuments(documents);
  }
}
