# Decompile-and-Diagnose AI Agent

This project implements an AI agent for analyzing the source code of decompiled Android applications to identify potential security vulnerabilities. The agent is built with LangGraph.js, Node.js, and TypeScript, and follows a three-phase analysis process.

## Architecture

The project is divided into a **Backend** (Node.js/Express) and a **Frontend** (React).

### Workflow Diagram

```mermaid
graph TD
    Start([Start]) --> Decompile[Decompilation Phase]
    Decompile -->|Success| Triage[Triage Phase]
    Decompile -->|Failure| Synthesis[Synthesis Phase]
    Triage --> SensitiveInfo[Sensitive Info Scan]
    SensitiveInfo -->|High Risk| VectorStore[Vector Store Ingestion]
    SensitiveInfo -->|Low Risk| Synthesis
    VectorStore --> CodeAnalysis[Code Analysis RAG]
    CodeAnalysis --> Synthesis
    Synthesis --> End([End])
```

### System Architecture

```mermaid
graph LR
    User[User] -->|Upload APK| Frontend[Frontend UI]
    Frontend -->|API Request| Backend[Backend Server]
    Backend -->|Run Agent| Agent[LangGraph Agent]
    Agent -->|Decompile| Docker[Docker - JADX]
    Agent -->|Analyze| LLM[Gemini]
    Agent -->|Stream Logs| Backend
    Backend -->|WebSocket| Frontend
```

## Folder Structure

-   **backend/**: Contains the Node.js server and the LangGraph agent logic.
-   **frontend/**: Contains the React-based user interface.

## Requirements

-   Node.js (v18 or later)
-   npm
-   Docker (for decompilation)
-   Google API Key (`GOOGLE_API_KEY`)
-   `strings` utility (for native scan)

## Setup

1.  **Clone the repository**:
    ```bash
    git clone <repository-url>
    cd android-security-agent
    ```

2.  **Backend Setup**:
    ```bash
    cd backend
    npm install
    # Create .env file with GOOGLE_API_KEY=...
    npm run build
    npm run serve
    ```

3.  **Frontend Setup**:
    ```bash
    cd frontend
    npm install
    npm run dev
    ```

## How to Run a Scan

1.  Start the backend server.
2.  Start the frontend development server.
3.  Open the frontend URL (usually `http://localhost:5173`).
4.  Upload an APK file.
5.  Watch the real-time logs and view the final report.

## Tools Overview

-   **`fsTools`**: File system operations.
-   **`shellTool`**: Executes shell commands (e.g., `strings`).
-   **`codeLoaderTool`**: Loads and splits Java code for RAG.
