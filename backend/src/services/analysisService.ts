import { app as agentApp } from "../graph.js";

interface Emitter {
  emit(event: string, ...args: any[]): boolean;
}

export async function runAnalysis(apkPath: string, outputDir: string, socket: Emitter) {
  try {
    socket.emit("log", { message: `[System] Starting analysis for ${apkPath}...` });

    const inputs = {
      apkPath,
      outputDir,
    };

    // Stream events from the agent
    const eventStream = await agentApp.streamEvents(inputs, { version: "v2" });

    for await (const event of eventStream) {
        // Customize logging based on event type
        const eventType = event.event;
        const eventName = event.name;
        
        if(eventType === "on_chain_start") {
             socket.emit("log", { message: `[Agent] Starting chain: ${eventName}` });
        } else if (eventType === "on_tool_start") {
             socket.emit("log", { message: `[Agent] Using tool: ${eventName}` });
        } else if (eventType === "on_chat_model_stream") {
            // Optional: stream tokens if needed
        } else if (eventType === "on_chain_end") {
             // Check if it's the final output
             if(eventName === "LangGraph") {
                 socket.emit("log", { message: `[Agent] Analysis complete.` });
                 if(event.data.output && event.data.output.synthesis) {
                     socket.emit("report", { report: event.data.output.synthesis });
                 }
             }
        }
    }

    socket.emit("status", { status: "completed" });

  } catch (error: any) {
    console.error("Analysis failed:", error);
    socket.emit("error", { message: `Analysis failed: ${error.message}` });
  }
}
