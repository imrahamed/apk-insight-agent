import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import multer from "multer";
import cors from "cors";
import { resolve } from "path";
import fs from "fs";
import { runAnalysis } from "./services/analysisService.js";
import "dotenv/config";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*", // Allow all origins for now, restrict in production
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());

// Configure multer for file uploads
const upload = multer({ dest: "uploads/" });

const OUTPUT_DIR = resolve(process.env.OUTPUT_DIR ?? "./decompiled_output");

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Upload Endpoint
app.post("/api/upload", upload.single("apk"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  const apkPath = resolve(req.file.path);
  const socketId = req.body.socketId; // Client should send their socket ID

  console.log(`[Server] Received APK: ${apkPath} from socket: ${socketId}`);

  res.json({ message: "Upload successful, analysis started", apkPath });

  // Run analysis asynchronously
  if (socketId) {
      const socket = io.to(socketId);
      runAnalysis(apkPath, OUTPUT_DIR, socket);
  } else {
      console.warn("[Server] No socket ID provided, analysis will run but client won't receive updates.");
      // Optionally run without socket or just log
  }
});

// List Reports Endpoint
app.get("/api/reports", (req, res) => {
  try {
    if (!fs.existsSync(OUTPUT_DIR)) {
      return res.json([]);
    }
    const files = fs.readdirSync(OUTPUT_DIR);
    // Filter for report directories or files if needed. 
    // For now, let's assume directories starting with 'report-' are reports
    const reports = files.filter(f => f.startsWith("report-")).map(f => {
        const stat = fs.statSync(resolve(OUTPUT_DIR, f));
        return {
            id: f,
            createdAt: stat.birthtime,
            path: resolve(OUTPUT_DIR, f)
        };
    });
    res.json(reports);
  } catch (error) {
    console.error("Error listing reports:", error);
    res.status(500).json({ error: "Failed to list reports" });
  }
});

// Get Report Content Endpoint
app.get("/api/reports/:id", (req, res) => {
    const reportId = req.params.id;
    const reportPath = resolve(OUTPUT_DIR, reportId, "report.md"); // Assuming report.md exists inside
    
    if (!fs.existsSync(reportPath)) {
        return res.status(404).json({ error: "Report not found" });
    }

    const content = fs.readFileSync(reportPath, "utf-8");
    res.json({ content });
});

export { app, httpServer };

// Only start the server if this file is run directly
import { fileURLToPath } from 'url';
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const PORT = process.env.PORT || 3000;
  httpServer.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });
}
