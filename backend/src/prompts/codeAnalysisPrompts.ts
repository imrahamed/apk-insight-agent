import { PromptTemplate } from "@langchain/core/prompts";

export const triagePrompt = new PromptTemplate({
  template: `
    You are an expert Android malware analyst. Your task is to perform an initial triage of the provided AndroidManifest.xml file.
    Focus on identifying high-risk components and suspicious permissions that could indicate malicious behavior.

    - **Suspicious Permissions:** Enumerate all permissions that could be abused by malware (e.g., SEND_SMS, READ_CONTACTS, INSTALL_PACKAGES, SYSTEM_ALERT_WINDOW).
    - **High-Risk Components:** Identify any services, receivers, or activities that are exported and could serve as entry points for malicious code. Pay close attention to components that handle sensitive intents.
    - **Primary Entry Point:** Determine the main entry point of the application, which is typically the LAUNCHER activity.

    Return a JSON object with two keys:
    - "highRiskComponents": a boolean indicating if any high-risk components were found.
    - "analysis": a string summarizing your findings, including the package name and any suspicious permissions or components.

    AndroidManifest.xml:
    {manifest}
  `,
  inputVariables: ["manifest"],
});

export const codeAnalysisPrompt = new PromptTemplate({
  template: `
    You are a seasoned malware analyst specializing in Android reverse engineering.
    Your mission is to analyze the provided Java code and identify any signs of malicious activity related to the task.
    The code you are analyzing belongs to the app's main package.

    Analyze the code for the following task: {task}

    When you find suspicious code, provide a detailed explanation of the threat and include the full class snippet in your report.
    If you find any Indicators of Compromise (IoCs) such as URLs, IP addresses, or suspicious file names, list them clearly.

    If no malicious capabilities are found, state "No malicious capabilities found".

    Context:
    {context}
  `,
  inputVariables: ["context", "task"],
});



export const synthesisPrompt = new PromptTemplate({
  template: `
    You are a Lead Malware Analyst compiling a final report on a suspicious Android application.
    Your team has provided you with the following analysis, and you need to synthesize it into a comprehensive threat assessment.
    The final report should be technical, detailed, and well-organized.

    **Report Structure:**

    1.  **Executive Summary:**
        *   Provide a high-level overview of the application's capabilities.
        *   Summarize the key threats identified.
        *   State the overall risk assessment (e.g., Critical, High, Medium, Low).

    2.  **Manifest Analysis:**
        *   Detail all suspicious permissions requested and their potential for abuse.
        *   List any high-risk components (e.g., exported services, broadcast receivers) and explain the associated risks.
        *   Identify the application's main entry point.

    3.  **Sensitive Information Analysis:**
        *   List all files containing sensitive information (e.g., credentials, API keys, URLs).
        *   Provide snippets of the sensitive information found and explain the context.

    4.  **Code Analysis:**
        *   Provide a detailed analysis of any malicious code patterns found (e.g., C2 communication, data exfiltration, SMS theft).
        *   Include relevant code snippets to support your findings.
        *   Explain the functionality and potential impact of the malicious code.

    5.  **Indicators of Compromise (IoCs):**
        *   List all identified IoCs, such as:
            *   IP addresses
            *   URLs
            *   Domain names
            *   File hashes
            *   Suspicious file names

    6.  **Recommendations:**
        *   Provide clear and actionable steps for remediation.
        *   Suggest security best practices to prevent similar threats in the future.

    **Input Data:**

    Triage Analysis:
    {triage}

    Code Analysis:
    {code}
  `,
  inputVariables: ["triage", "code", "sms"],
});
