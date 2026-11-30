# SecureScan — AI-Assisted Code Vulnerability Analyzer

SecureScan is a full-stack static code security analyzer built with **Node.js**, **Express**, and the **Google Gemini API**. Developers and students can paste source code in any language to receive severity-ranked vulnerability reports, attacker abuse scenarios, automated code remediation, a deterministic **A–F** security grade, and an explicit breakdown of static analysis blind spots.

## Overview

Traditional static linters flag syntax issues without explaining real-world exploitability, while raw LLM prompts often produce unstructured feedback. SecureScan pairs structured JSON schema enforcement on the backend with deterministic client-side risk scoring to deliver consistent, actionable security reviews while keeping API credentials isolated on the server.

## Core Capabilities

* **Multi-Language Static Auditing:** Analyzes code snippets across languages with automatic language detection or explicit language selection.
* **Severity-Ranked Vulnerability Breakdown:** Classifies detected flaws into **Critical**, **High**, **Medium**, and **Low** tiers with CWE/category tags, exact line ranges, and confidence scores.
* **Exploitability & Remediation Workflow:** Details the root cause of each vulnerability, explains how an attacker could exploit it in context, and offers a one-click **Fix Detected Issues** patch generator.
* **Deterministic Risk Grading (`A–F`):** Computes a numerical risk score and letter grade locally on the frontend based on finding severity weights rather than relying on arbitrary model grading.
* **"What I Probably Missed" Blind-Spot Analysis:** Surfaces runtime, infrastructure, dependency, and configuration risks that cannot be verified from an isolated code snippet alone.
* **Server-Side Credential Isolation:** Routes all Gemini API requests through an Express `/api/analyze` endpoint so API keys remain strictly on the server.

## System Architecture

```text
Client Browser (HTML / CSS / Vanilla JS)
  │
  ├──► Local Deterministic Scoring Engine (A–F Grade & Risk Score)
  │
  └──► POST /api/analyze
         │
         ▼
   Node.js + Express Server
         │
         ▼  (Server-side API Key + Structured JSON Schema)
   Google Gemini API (gemini-3.5-flash-lite)
```

## Tech Stack

* **Backend:** Node.js, Express.js, `dotenv`
* **AI Integration:** Google Gemini API (`gemini-3.5-flash-lite`) with structured JSON output
* **Frontend:** HTML5, CSS3 (Light/Dark theme), Vanilla JavaScript

## Local Setup

### Prerequisites
* [Node.js](https://nodejs.org/) (v18 or higher)
* A [Google AI Studio](https://aistudio.google.com/) API key

### Installation

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/praveen-dontukurti/securescan-code-auditor.git](https://github.com/praveen-dontukurti/securescan-code-auditor.git)
   cd securescan-code-auditor
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy the example environment file and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your credentials:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   PORT=3000
   ```

4. **Run the application:**
   ```bash
   npm start
   ```
   Open `http://localhost:3000` in your browser. *(Run via `npm start` rather than opening `public/index.html` directly so the Express `/api/analyze` backend is active.)*

## Repository Structure

```text
securescan-code-auditor/
├── public/
│   ├── index.html       # Main interface, language selector, and sample presets
│   ├── style.css        # Responsive layout and dark/light theme styling
│   └── app.js           # API client, finding cards, fix view, and A–F grading logic
├── server.js            # Express server and Gemini API request handler
├── package.json         # Project metadata and npm scripts
├── .env.example         # Template for required environment variables
├── .gitignore           # Excludes .env and node_modules from Git
└── README.md            # Project documentation
```

## Limitations & Responsible Use

SecureScan is built for educational code review and early pre-commit sanity checks. While structured output enforces consistent formatting, AI-assisted analysis can occasionally produce false positives or miss context-dependent vulnerabilities across external files and runtime environments. Always validate suggested patches before deploying to production.