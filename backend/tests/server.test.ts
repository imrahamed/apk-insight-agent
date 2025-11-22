import request from "supertest";
import { jest } from "@jest/globals";

// Mock the agent graph
jest.mock("../src/graph.js", () => ({
  app: {
    streamEvents: jest.fn(),
  },
}));

import { app } from "../src/server.js";

describe("API Endpoints", () => {
  it("GET /api/reports should return an array", async () => {
    const res = await request(app).get("/api/reports");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("POST /api/upload should fail without file", async () => {
    const res = await request(app).post("/api/upload");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("No file uploaded");
  });
});
