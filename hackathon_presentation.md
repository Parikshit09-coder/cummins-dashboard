# Hackathon Submission: AIOps Command Center (Cummins Dashboard)

## 1. Solution Overview

**High-Level Solution:**
The AIOps Command Center is an intelligent, centralized dashboard designed to streamline incident management and system monitoring for DevOps and SRE teams. It acts as a bridge between raw telemetry/log data and actionable insights. By aggregating real-time metrics (CPU, memory, pod health) and leveraging an AI-powered Root Cause Analysis (RCA) engine, the system automatically diagnoses infrastructure anomalies and suggests precise remediation steps, drastically reducing Mean Time To Resolution (MTTR).

**Key Features:**
*   **Real-Time Telemetry Visualization:** Interactive charts for CPU/Memory utilization and Pod Health Heatmaps.
*   **Automated Root Cause Analysis (RCA):** AI-driven insights that analyze error logs and system anomalies to pinpoint the exact cause of an incident.
*   **Centralized Incident Tracking:** MongoDB-backed logging system (`ai_logging` and `aiops_tracker`) to track issues from detection to resolution.
*   **Dynamic Workflow Timelines:** Visual representation of incident life cycles and system health events.

---

## 2. AI Assisted Problem Solving

**How AI helped break down the problem:**
AI was leveraged both as a core product feature and as a development assistant. 
*   **During Development:** AI (coding assistants) helped quickly prototype complex Next.js architectural patterns, debug difficult MongoDB Atlas connection issues, and generate the boilerplate for full-stack data streaming.
*   **Within the Product:** The problem of "alert fatigue" and "log overload" is solved by the AI RCA engine. It digests complex, multi-layered error stack traces and translates them into plain-english summaries and actionable, step-by-step resolution checklists for the user.

**Iterations & Learning:**
*   **Iteration 1:** Initially pulling raw logs and metrics caused performance bottlenecks. *Learning:* We needed to refine the backend to aggregate metrics locally before streaming state to the front end.
*   **Iteration 2:** Early AI prompts resulted in generic advice. *Learning:* We iterated on the prompt design to inject strict boundary conditions and exact system context, forcing the AI to provide infrastructure-specific answers.
*   **Iteration 3:** Resolving Next.js API route database connection instability (DNS resolution issues) taught us robust error handling and proper connection pooling with MongoDB Atlas.

---

## 3. AI Engineering

**Tools Used:**
*   **LLMs & APIs:** Generative AI APIs (e.g., Gemini/OpenAI API) to power the Root Cause Analysis engine.
*   **MCP Servers:** Model Context Protocol utilized to give the AI secure, standardized access to local system logs and telemetry data streams.
*   **Backend Intermediary:** Next.js API Routes acting as the secure orchestration layer between the frontend UI, MongoDB, and the AI models.

**Prompt Strategy:**
We utilize **Context-Grounded Prompting**. Instead of asking open-ended questions, the backend dynamically constructs a prompt containing:
1. The exact error trace or metric anomaly.
2. The recent timeline of events from the `aiops_tracker`.
3. Strict instructions regarding the required output format (e.g., JSON or Markdown checklist).
This ensures the LLM acts as an analytical engine rather than a generic chatbot.

**Hallucination & Error Handling:**
*   **Data Boundary Constraints:** The AI is strictly instructed with prompts like: *"If the provided logs do not contain conclusive evidence of an error, respond with 'Insufficient data' and do not guess."*
*   **Graceful Degradation:** If the LLM API times out or returns a malformed response, the frontend catches the error and falls back to displaying the raw logs, ensuring the user is never left with a broken UI or misleading information.

---

## 4. Technical Architecture

**Systems Design:**
The application uses a modern client-server architecture. The frontend is a React-based Single Page Application (SPA) that consumes RESTful endpoints. The backend consists of Next.js serverless API routes (`/api/metrics`, `/api/issues`) that handle business logic, interface securely with the MongoDB database cluster, and orchestrate calls to external AI services. This separates concerns, keeping API keys secure on the server while delivering a highly responsive user experience. 

**Tech Stack:**
*   **Frontend:** Next.js, React (TypeScript, TSX), Tailwind CSS (for responsive, dynamic styling), Recharts (for telemetry visualization).
*   **Backend:** Next.js API Routes (Node.js environment).
*   **Database:** MongoDB Atlas (Mongoose ODM).
*   **AI Integrations:** LLM API for Root Cause Analysis, Model Context Protocol (MCP).

---

## 5. Challenges & Learning

**Challenges faced in using AI:**
*   **Context Window Limits:** Feeding massive, raw server log files into the LLM API often exceeded token limits or diluted the AI's focus.
*   **Deterministic Outputs:** Ensuring the AI returned consistently formatted data (like bulleted lists for remediation steps) that the frontend could reliably parse and render.
*   **Integration Bugs:** Debugging local vs. cloud database connection strings and DNS caching issues across the Next.js environments.

**How did your team overcome them?:**
*   To solve token limits, we implemented a pre-filtering mechanism in the backend to extract only `ERROR` and `CRITICAL` log traces within a specific time window before submitting them to the AI.
*   We enforced JSON schema requirements in our prompt engineering to guarantee the AI returned data in a perfectly parsable structure.
*   Network connection issues were methodically debugged by isolating the Next.js database configuration and implementing robust Mongoose connection pooling.

**If you had unlimited time and money, how would you make the product better?:**
1.  **Auto-Remediation Execution:** Transition the AI from a purely *advisory* role to an *active* role. It could safely execute rollback scripts, query Kubernetes APIs, and restart failing pods automatically across environments.
2.  **Predictive Machine Learning:** Instead of relying on 3rd-party LLMs for post-incident analysis, train a lightweight, in-house predictive model on the company's specific historical infrastructure data to predict and mitigate outages *before* they occur.
3.  **Multi-Agent Architecture:** Dedicate separate specialized AI agents (e.g., a "Database Performance Agent", a "Network Security Agent") that continuously monitor different microservices and converse with each other to diagnose highly complex, cascading system failures.
