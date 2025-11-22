import { Tool } from "@langchain/core/tools";
import { exec } from "child_process";
import { promisify } from "util";

const execPromise = promisify(exec);

// A tool for executing shell commands
export class ShellTool extends Tool {
  name = "shell";
  description = "Executes a shell command.";

  constructor() {
    super();
  }

  protected async _call(command: string): Promise<string> {
    try {
      const { stdout, stderr } = await execPromise(command);
      if (stderr) {
        return `stderr: ${stderr}`;
      }
      return stdout;
    } catch (error: any) {
      return `Error executing command: ${error.message}`;
    }
  }
}
