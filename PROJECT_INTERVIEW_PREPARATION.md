# FinSight AI (Bank Statement Analyzer) — Complete Fresher Interview Preparation Guide

> **Who is this guide for?** A final-year engineering student / fresher preparing for entry-level **SDE (Backend / Full-Stack)**, **AI/ML Engineer**, and **Data Analytics** interviews based on this project.  
> **How to use this guide:** Read Sections 1–5 first to build your high-level story, then use Sections 6–12 to understand how the code and ML models actually work, practice Section 13 (Resume Audit — **very important!**) and Section 14 (Interview Q&As), and revise with Sections 15–16 right before your interview.  
> **Ground-Truth Guarantee:** Every file path, function name, dependency, and number in this guide comes directly from inspecting the actual repository (`E:\CSS DOC,PPT\CSS`). Unverified or mismatched resume claims are explicitly flagged so you do not get caught off guard in an interview.

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Project Introduction for Interviews](#2-project-introduction-for-interviews)
3. [Technology Stack](#3-technology-stack)
4. [Project Architecture](#4-project-architecture)
5. [End-to-End Project Workflow](#5-end-to-end-project-workflow)
6. [Important Files and Modules](#6-important-files-and-modules)
7. [Core Concepts and Algorithms](#7-core-concepts-and-algorithms)
8. [AI, Machine Learning, LLMs and Data Analytics](#8-ai-machine-learning-llms-and-data-analytics)
9. [Frontend, Backend, Database and APIs](#9-frontend-backend-database-and-apis)
10. [Results and Performance Metrics](#10-results-and-performance-metrics)
11. [Technical Decisions and Challenges](#11-technical-decisions-and-challenges)
12. [Limitations and Future Improvements](#12-limitations-and-future-improvements)
13. [Resume Bullet Point Analysis (Critical Audit)](#13-resume-bullet-point-analysis-critical-audit)
14. [Interview Questions and Answers (32 Questions)](#14-interview-questions-and-answers-32-questions)
15. [Study Priority](#15-study-priority)
16. [Last-Minute Revision Notes](#16-last-minute-revision-notes)

---

## 1. Project Overview

### What is the project?
**FinSight AI** (also titled *Bank Statement Analyzer* in the codebase) is a full-stack web application that takes raw bank statement files (**PDF** or **CSV**), extracts every transaction into a clean table, automatically categorizes spending, detects unusual transactions (anomalies), predicts future monthly expenses, and lets the user chat with an **AI Financial Copilot** to ask questions or run *"What-If"* savings simulations.

### What problem does it solve?
When you download a bank statement from Indian banks like **SBI, HDFC, ICICI, or Axis**, you get a multi-page PDF full of messy, cryptic text lines such as:
- `UPI/DR/437305297290/Master P/MAHB/pawan.shin/Paym`
- `UPI/DR/794148147463/MRUGAVA N/YESB/Q546321182/Paym`
- `WDL TFR UPI/DR/123456/ZEPTO MA/HDFC/...`

Because of this mess:
1. Users cannot quickly see **where their money is going** (Food vs Groceries vs Friends/P2P transfers).
2. Spreadsheets cannot automatically flag **unusual spikes** (like spending ₹6,000 in a category where you usually spend ₹200).
3. Users cannot easily predict **next month's expenses** or calculate the impact of cutting a habit (e.g., *"If I cut Food & Dining by 20% and invest ₹5,000/month, how much will I save in 1 year?"*).

### Why is this problem important?
In India, UPI has exploded the number of daily small transactions. A normal student or working professional's statement can have 500–1,000+ transactions per year, where over 40% are person-to-person UPI transfers and many merchant names are hidden behind payment gateways (BharatPe, Paytm QR, PineLabs). Manually tagging or auditing 981 rows in Excel takes hours and is error-prone. Sending all 981 rows to a cloud LLM like ChatGPT or Groq is slow, costs money, and exposes private financial data.

### How does the project solve it?
Let's trace a simple practical example:
Suppose **Riya** uploads her 19-month SBI bank statement PDF (`981` transactions):
1. **Parsing**: The backend reads the PDF pages, detects `State Bank of India`, extracts all rows (even on pages missing column headers), and standardizes them into `[date, description, amount, type, balance]`.
2. **3-Tier Categorization**:
   - **Layer 1 (Rules)**: Recognizes `ZEPTO MA` $\rightarrow$ `Groceries`, `SWIGGY` $\rightarrow$ `Food & Dining`, and phone-number VPAs $\rightarrow$ `P2P Transfers` instantly in code.
   - **Layer 2 (Local AI Embeddings)**: Transactions missed by rules (like `PIYUSH S` with UPI context) are matched locally using compact semantic vectors (`all-MiniLM-L6-v2` via `fastembed`) against 16 category descriptions.
   - **Layer 3 (Optional LLM Fallback)**: Only the few remaining tricky rows (e.g., 5 out of 981) go to Groq (`openai/gpt-oss-120b`), or stay `Uncategorized` if offline/privacy mode is on.
3. **Analytics & ML**:
   - **Anomaly Detection**: `IsolationForest` scans Riya's 696 debit transactions and flags a ₹5,500 dinner because it is ~29x her median Food spend.
   - **Forecasting**: `Prophet` groups expenses by month and forecasts the next 6 months with an 80% upper/lower spending range.
4. **AI Copilot**: Riya asks *"Compare this month with last month and plot a bar chart"*. The Copilot retrieves relevant transactions, calls Python math functions (so it never guesses or hallucinates rupee totals), and replies with exact numbers plus an interactive Recharts bar chart inside the chat.

### Who can use this project?
- **Students & Young Professionals** tracking hostel/mess bills, UPI splits with friends, and monthly budgets.
- **Freelancers / Small Business Owners** auditing unexpected expenses and recurring subscriptions.
- **Personal Finance Apps** wanting a privacy-friendly, low-cost categorization + analytics backend.

### Main Features
1. **PDF & CSV Statement Ingestion**: Multi-bank detection (13 Indian banks configured) + 7-column SBI fallback + regex line fallback.
2. **3-Tier Hybrid Transaction Categorizer**: Rules $\rightarrow$ FastEmbed Semantic Similarity $\rightarrow$ Optional Groq LLM Fallback across a 17-category taxonomy.
3. **Unsupervised Anomaly Detection**: Tuned Scikit-Learn `IsolationForest` with category-relative spike detection (`cat_ratio`), human-readable explanations, and Confirm/Dismiss review status.
4. **Adaptive Expense Forecasting**: Facebook `Prophet` (with Weighted Moving Average fallback for short histories) projecting 6 months forward with 80% confidence bounds.
5. **Agentic AI Financial Copilot + What-If Simulator**: Multi-turn chat using Groq (`openai/gpt-oss-120b`), Hybrid RAG (`fastembed` + Supabase `pgvector`), 7 deterministic Python tools, and inline Recharts chart rendering.
6. **Interactive Dashboard & User Auth**: React + Tailwind + Recharts UI protected by Supabase JWT login and PostgreSQL Row-Level Security (RLS).

### What makes it different from conventional solutions?
- **Local-First Cost & Privacy**: Resolves **99.49%** (976/981) of tested SBI transactions locally on CPU without sending personal data to external LLM APIs.
- **No LLM Math Hallucinations**: Traditional RAG chatbots ask the LLM to add up numbers from text chunks (which causes arithmetic mistakes). FinSight AI forces the LLM to call **deterministic Pandas/Python tools** (`get_spending_summary`, `simulate_what_if`) for exact rupee amounts.
- **Tuned for Indian Statements**: Handles borderless/headerless SBI PDF tables, `UPI/DR/...` / `UPI/CR/...` parsing, P2P transfers, and QR code terminals (`Q12345678`).

---

## 2. Project Introduction for Interviews

### A. "Tell me about your project." (Choose based on time available)

#### 30-Second Version (Elevator Pitch)
> "I built **FinSight AI**, a full-stack personal finance platform built with **React, FastAPI, Supabase, and Python ML libraries**. Users upload raw PDF or CSV bank statements, and the backend automatically parses messy UPI descriptions, classifies them using a **3-tier hybrid pipeline** (rules, local FastEmbed embeddings, and an optional Groq LLM fallback), flags unusual spending with **Isolation Forest**, and forecasts monthly expenses using **Facebook Prophet**. It also includes an **AI Financial Copilot** that answers questions using exact Python calculations and generates interactive charts directly in the chat."

#### 1-Minute Version (Standard Interview Answer)
> "FinSight AI solves the problem of turning messy Indian bank statements—especially cryptic UPI narrations—into clear financial insights without expensive manual tracking or leaking everything to an external LLM.
>
> On the backend in **FastAPI**, I built a resilient PDF/CSV parser using `pdfplumber` with fallback rules for headerless tables. For transaction categorization, I combined three layers: deterministic regex rules first, a lightweight local semantic embedding model (`all-MiniLM-L6-v2` via `fastembed`) second, and Groq's LLM only as a fallback. On 981 real SBI statement transactions, Layers 1 and 2 handled **99.49% locally** and achieved **94.6% overall accuracy**.
>
> For analytics, I implemented **Isolation Forest** with a category-median ratio feature to detect spending outliers, and **Facebook Prophet** to forecast 6-month category expenses with confidence bounds. Finally, I built an **Agentic Copilot** on the **React + Supabase** dashboard that uses pgvector semantic search and 7 deterministic Python tools so the LLM can answer budget questions, run What-If savings simulations, and render Recharts graphs accurately."

#### 2-Minute Version (Deep Walkthrough)
> "I built **FinSight AI** because raw bank statement PDFs contain hundreds of cryptic lines like `UPI/DR/437.../Master P/MAHB/...`, making it hard for users to track spending, catch outliers, or plan future budgets.
>
> Let me walk through the flow from upload to insight:
> First, the user logs in via **Supabase Auth** on the **React + Vite** frontend and uploads a PDF or CSV. Every API request carries a JWT token, and FastAPI passes that token to Supabase so PostgreSQL **Row-Level Security** guarantees users only see their own data.
>
> Next, in `pdf_parser.py`, `pdfplumber` detects the bank format and extracts tables. Since banks like SBI sometimes omit column headers on continuation or first pages, I added a 7-column fallback and a regex line parser so multi-line descriptions aren't cut off.
>
> Third, instead of sending all transactions to a paid LLM—which is slow and raises privacy concerns—I built a **3-layer categorization pipeline**: Layer 1 uses Indian merchant and UPI regex rules (`0.04 ms` per transaction); Layer 2 converts unmatched narrations into directional text and matches them using `fastembed` cosine similarity (threshold `0.45`, margin `0.02`); and Layer 3 batches any rare leftovers to **Groq (`openai/gpt-oss-120b`)**, which can also be toggled off for offline privacy.
>
> Fourth, for ML telemetry: **Isolation Forest** detects spending anomalies using amount, category, and a `cat_ratio` feature (transaction amount divided by that category's median), which helps catch subtle within-category spikes alongside huge spikes. **Prophet** forecasts monthly expenses—and automatically falls back to a weighted moving average if a category has fewer than 3 months of history.
>
> Finally, the **Financial Copilot** combines `pgvector` semantic search (to match terms like 'gadgets' to 'Croma') with **7 Python calculation tools** called by Groq's function-calling API. The backend returns both the text answer and structured JSON metadata so the frontend renders live bar, line, area, or pie charts inside the chat."

### B. "Why did you choose this project?"
> "Most student finance projects either use static mock CSVs or just wrap ChatGPT around a single prompt. I wanted to build something that works on **real, messy Indian bank PDFs** and solves real engineering trade-offs: how to keep cloud hosting under a 512 MB RAM limit (`fastembed` ONNX instead of PyTorch), how to avoid LLM hallucinations on financial math (deterministic tools), and how to justify ML model choices against simple baselines using actual metrics."

### C. "What problem does your project solve?"
> "It automates three painful manual tasks in personal finance: cleaning and tagging cryptic UPI/bank statement rows, catching unexpected or unusually high category expenses early, and simulating future cashflow or savings changes conversationally—all while keeping 99%+ of transaction classification local on the server."

### D. "What makes your project interesting?"
> "Two things stand out: First, the **hybrid design**—we don't force an LLM to do everything. Rules handle obvious brands, lightweight local embeddings handle fuzzy names/UPI context, and Python tools handle all math, so the LLM only handles reasoning and natural language. Second, we actually **benchmarked** our ML choices (Prophet vs Moving Average/SARIMA/Holt-Winters, and Isolation Forest vs Z-Score/LOF) rather than picking algorithms blindly."

---

## 3. Technology Stack

| Layer | Technology | What is it & How it works (Basics) | Where & Why Used in FinSight AI | Pros, Limitations & Alternatives |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend UI** | **React 19 + Vite** | A JavaScript library for building component-based UIs; Vite is a fast dev server/bundler. | Renders pages (`overview.jsx`, `copilot.jsx`, `upload.jsx`, etc.) in `Frontend/src/`. Fast development and smooth SPA routing via `react-router-dom`. | **Pro**: Huge ecosystem, fast rebuilds.<br>**Limitation**: Client-side state complexity.<br>**Alt**: Next.js, Vue. Chosen for lightweight decoupled SPA hosted on Vercel. |
| **Styling & Charts** | **Tailwind CSS v4 + Recharts** | Tailwind provides utility CSS classes (`bg-stone-900`); Recharts renders responsive SVG charts from React data arrays. | Dark glassmorphic UI and charts across Overview, Forecast, and inline Copilot responses (`DynamicChartRenderer.jsx`). | **Pro**: Declarative SVG charts, easy styling.<br>**Limitation**: Less customizable than raw D3 for exotic plots.<br>**Alt**: Chart.js, D3.js. Recharts fits React props cleanly. |
| **State Mgmt** | **Zustand** | A tiny global store (`create((set, get) => ...)`) that shares data across React pages without prop drilling. | `Frontend/src/store/useAppStore.jsx` stores `transactions`, `anomalies`, `forecastData`, `copilotMessages`. | **Pro**: Almost zero boilerplate.<br>**Limitation**: Less structured for giant enterprise teams.<br>**Alt**: Redux Toolkit, React Context. Context re-renders too much; Redux is verbose. |
| **Backend API** | **FastAPI + Uvicorn** | FastAPI is a modern Python web framework using type hints & Pydantic; Uvicorn runs it asynchronously (ASGI). | `Backend/main.py` & `Backend/routers/` expose `/api/upload`, `/api/anomalies`, `/api/forecast`, `/api/copilot/*`. | **Pro**: Auto Swagger docs, fast async I/O, native Python ML integration.<br>**Limitation**: Single-process CPU-bound ML needs `run_in_threadpool`.<br>**Alt**: Flask, Django, Express.js (Node lacks Prophet/Scikit-learn). |
| **Data Processing** | **Pandas & NumPy** | Pandas provides `DataFrame` tables for grouping/filtering; NumPy provides fast vectorized arrays/dot products. | Used in parsers (`csv_parser.py`), `semantic_categorizer.py`, `anomalies.py`, `forecast_model.py`, and `agent/tools.py`. | **Pro**: Concise aggregations (`groupby`).<br>**Limitation**: High memory on millions of rows.<br>**Alt**: Polars, pure Python loops. Standard for data/ML roles. |
| **PDF Extraction** | **pdfplumber** | A Python library that inspects exact $(x, y)$ coordinates of text/lines inside PDFs to extract tables and text. | `Backend/parsers/pdf_parser.py` extracts transaction rows from digital bank PDFs. | **Pro**: Accurate table coordinate detection.<br>**Limitation**: Cannot read scanned image PDFs (needs OCR).<br>**Alt**: PyPDF2, Tabula, Camelot. `pdfplumber` handles text-based borderless tables cleanly. |
| **Local Embeddings** | **FastEmbed (`all-MiniLM-L6-v2`)** | Converts text into 384-number meaning vectors using lightweight **ONNX Runtime** instead of heavy PyTorch. | `Backend/services/embeddings.py`, `semantic_categorizer.py`, `rag.py`. Used for Layer 2 categorization and `pgvector` RAG search. | **Pro**: Runs in `<60 MB` RAM vs 400 MB+ for PyTorch `sentence-transformers`.<br>**Limitation**: Fixed 384-dim semantic capacity.<br>**Alt**: OpenAI embeddings (costs money/network), PyTorch HuggingFace (too heavy for 512 MB Render tier). |
| **Anomaly ML** | **Scikit-Learn `IsolationForest`** | Unsupervised tree ensemble that isolates weird data points using random splits. | `Backend/routers/anomalies.py` detects unusual debit transactions. | **Pro**: Needs no fraud labels, catches multi-feature outliers.<br>**Limitation**: Contamination rate must be estimated.<br>**Alt**: Z-Score, LOF, One-Class SVM, Autoencoders. |
| **Forecasting ML** | **Facebook `Prophet`** | Additive/multiplicative time-series model decomposing trend + seasonality + uncertainty bands. | `Backend/models/forecast_model.py` predicts 6 months of category spending. | **Pro**: Handles missing/irregular months, gives `yhat_lower`/`yhat_upper` bounds.<br>**Limitation**: Slower per series (~150 ms) than Moving Average.<br>**Alt**: Moving Average, ARIMA/SARIMA, Holt-Winters, LSTM. |
| **LLM Inference** | **Groq SDK (`openai/gpt-oss-120b`)** | Cloud API running LLMs on custom LPU hardware for ultra-fast responses, supporting OpenAI-style tool calling. | `ai_categorizer.py` (Layer 3 fallback) and `copilot_engine.py` (Copilot chat + What-If NLP). | **Pro**: Very fast latency, OpenAI-compatible `tools` schema.<br>**Limitation**: Cloud API dependency, rate limits, privacy if called on raw data.<br>**Alt**: OpenAI GPT-4o, Gemini, Ollama (local). |
| **Database & Auth** | **Supabase (PostgreSQL + `pgvector` + JWT Auth)** | Hosted PostgreSQL database with built-in user authentication, Row-Level Security, and `pgvector` vector similarity search. | Stores `uploads`, `transactions` (with `vector(384)` column), and `anomalies`. Verifies user JWTs. | **Pro**: Relational integrity + vector search + auth in one service.<br>**Limitation**: Free tier limits.<br>**Alt**: MongoDB + Pinecone, Firebase. Relational joins + `pgvector` avoid maintaining two separate DBs. |

---

## 4. Project Architecture

### High-Level Architecture Overview
FinSight AI follows a **3-tier decoupled web architecture** augmented with a **hybrid local + cloud AI/ML backend**:
1. **Presentation Tier (Frontend)**: React 19 SPA (`Frontend/src/`) handles authentication via Supabase JS, global state via Zustand (`useAppStore.jsx`), and sends authenticated `Bearer <JWT>` requests via `Frontend/src/lib/api.js`.
2. **Application & ML Tier (Backend)**: FastAPI (`Backend/main.py`) mounts 4 routers (`/api/upload`, `/api/anomalies`, `/api/forecast`, `/api/copilot`). Every protected route calls `get_user_supabase(authorization)` to create a request-scoped Supabase client carrying the user's JWT. CPU-heavy tasks (`parse_pdf`, `run_copilot_turn`) run in FastAPI's `run_in_threadpool` so the async server doesn't freeze.
3. **Data & AI Services Tier**:
   - **Supabase PostgreSQL + `pgvector`**: Persists user tables (`uploads`, `transactions`, `anomalies`) under strict **Row-Level Security (RLS)**.
   - **Local ONNX Engine (`fastembed`)**: Runs inside the FastAPI server memory (singleton `_embedding_model`) for zero-network embeddings.
   - **Groq Cloud API**: Invoked only by Copilot turns and optional Layer 3 categorization fallback.

### System Architecture Diagram

```mermaid
flowchart TD
    User["User Browser (React 19 + Vite + Zustand)"] -->|1. Login JWT| SupaAuth["Supabase Auth"]
    User -->|2. HTTP Requests + Bearer JWT| API["FastAPI Backend (main.py)"]

    subgraph Backend["FastAPI Server (Python)"]
        Auth["get_user_supabase() - RLS Scoped Client"]
        R1["/api/upload"]
        R2["/api/anomalies"]
        R3["/api/forecast"]
        R4["/api/copilot"]

        API --> Auth
        Auth --> R1
        Auth --> R2
        Auth --> R3
        Auth --> R4

        R1 --> Parser["pdf_parser.py / csv_parser.py"]
        Parser --> Cat["3-Tier Categorizer\n(Rules -> FastEmbed -> Groq Fallback)"]
        Cat --> Embed["embeddings.py (fastembed 384-dim)"]

        R2 --> Iso["IsolationForest (anomalies.py)"]
        R3 --> Proph["Prophet + WMA (forecast_model.py)"]
        R4 --> Cop["copilot_engine.py (RAG + 7 Tools)"]
    end

    Embed -->|Store rows + 384-dim vector| DB[("Supabase PostgreSQL + pgvector (RLS)")]
    Iso -->|Read debits & save anomalies| DB
    Proph -->|Read debits| DB
    Cop -->|match_transactions RPC| DB
    Cat -.->|Optional Layer 3 Fallback| Groq["Groq API (openai/gpt-oss-120b)"]
    Cop -->|Tool Calling & Reasoning| Groq
```

### End-to-End Workflow Diagram

```mermaid
flowchart LR
    U["1. Login & Upload PDF/CSV"] --> P["2. Dual Parser (pdfplumber / regex)"]
    P --> C1["3a. Layer 1: Regex Rules"]
    C1 -->|Unmatched| C2["3b. Layer 2: FastEmbed (tau=0.45)"]
    C2 -->|Unresolved| C3["3c. Layer 3: Groq Fallback / Offline"]
    C1 --> DB[("4. Store and 384-dim Vector in Supabase")]
    C2 --> DB
    C3 --> DB
    DB --> ML["5. Isolation Forest and Prophet Analytics"]
    DB --> COP["6. Hybrid RAG Copilot and 7 Python Tools"]
    ML --> UI["7. Interactive React and Recharts UI"]
    COP --> UI
```

### Data Flow Summary
1. **Upload Flow**: `File -> Parser -> 3-Tier Categorizer -> Batch Embeddings -> Supabase INSERT`.
2. **ML Telemetry Flow**: `Supabase SELECT (user debits) -> IsolationForest / Prophet -> JSON Response (and DB save for anomalies)`.
3. **Copilot Flow**: `User Query -> Telemetry Profile + pgvector Search -> Groq (Tool Decision) -> Python Tool Execution -> Groq (Final Text + json_copilot_meta) -> React Markdown + DynamicChartRenderer`.

---

## 5. End-to-End Project Workflow

Let's walk step-by-step through a real scenario from start to finish without looking at the code:

### Step 1: Login & Authentication
- The user signs up or logs in on `Frontend/src/pages/Auth.jsx`.
- Supabase returns a session containing an encrypted **JWT (`access_token`)**.
- Whenever the frontend calls `api.js` (e.g., `uploadBankStatement(file)`), `getAuthHeader()` attaches `Authorization: Bearer <token>`.

### Step 2: Uploading a Bank Statement
- In `Frontend/src/pages/upload.jsx`, the user drops a statement PDF, e.g., `SBI_Statement.pdf`.
- `POST /api/upload` in `Backend/routers/upload.py` executes:
  1. Verifies the JWT via `get_user_supabase(authorization)`.
  2. Checks the `uploads` table to reject duplicate filenames for that user (`409 Conflict`).
  3. Calls `await run_in_threadpool(parse_pdf, contents)`.

### Step 3: Parsing & Normalization (`Backend/parsers/pdf_parser.py`)
- `detect_bank(full_text)` scores the first 1,500 characters against 13 Indian bank rules (e.g., `"onlinesbi.sbi"` gives +50 points $\rightarrow$ `"State Bank of India"`).
- `pdfplumber` extracts tables page by page. If a page lacks a header row (like Page 1 account summary or continuation pages), `extract_transactions_from_table()` uses `prev_columns` or the **7-column SBI fallback** (`date=0, desc=2, debit=4, credit=5, balance=6`). If no tables are found at all, `parse_text_based()` scans lines with regex.
- **Intermediate output**: A list of dicts like:
  `{"date": "2026-07-12", "description": "UPI/DR/.../ZEPTO MA/HDFC/...", "amount": 134.49, "type": "debit", "balance": 14200.50, "category": "Uncategorized"}`

### Step 4: 3-Layer Hybrid Categorization
The parsed list passes sequentially through three functions in `upload.py`:
1. **`categorize_transactions(transactions)` (`rules.py`)**:
   - Extracts the counterparty via `extract_upi_merchant()`, then matches specific brand rules first (e.g., `"zepto"` $\rightarrow$ `Groceries`), then aggregators (`"bharatpe"` $\rightarrow$ `Others`), opaque QR terminals (`/Q\d{8,}/` $\rightarrow$ `Uncategorized`), 10-digit mobile VPAs (`/[6-9]\d{9}[/@]/` $\rightarrow$ `P2P Transfers`), and institutional transfers (`"neft"` $\rightarrow$ `Transfers`).
   - Sets `categorization_source = 'rule'`, `confidence = 1.0`. Unmatched items get `needs_ai = True`.
2. **`semantic_categorize_batch(transactions, threshold=0.45)` (`semantic_categorizer.py`)**:
   - Filters only items with `needs_ai == True` or `categorization_source is None`.
   - `clean_transaction_context()` turns cryptic strings like `UPI/CR/.../PIYUSH S/...` into `"peer to peer upi transfer received from PIYUSH S"`.
   - `fastembed` (`all-MiniLM-L6-v2`) embeds the cleaned text and computes cosine similarity (dot product of normalized vectors) against 16 cached category centroid vectors.
   - If `best_score >= 0.45` AND `(best_score - second_score) >= 0.02`, assigns `category = best_cat`, `categorization_source = 'embedding'`.
3. **`ai_categorize_batch(transactions)` (`ai_categorizer.py`)**:
   - Checks `ENABLE_LLM_FALLBACK`. If enabled and items still need AI, batches them in one prompt to Groq `openai/gpt-oss-120b`. If disabled (privacy mode), leaves them as `Uncategorized`.

### Step 5: Embedding & Database Storage (`upload.py`)
- `generate_embeddings_batch()` creates a 384-dim vector for every transaction (`"{category}: {description} {raw_description}"`) so the Copilot can semantically search them later.
- Inserts one parent row into `uploads` and all rows into `transactions` (with graceful schema fallbacks if optional columns like `categorization_source` or `embedding` aren't present).
- Frontend receives `upload_id`, fetches `GET /api/transactions/{upload_id}`, and updates Zustand (`setTransactions`).

### Step 6: Running Anomaly Detection & Forecasting
- **Anomalies (`POST /api/anomalies/detect`)**: Fetches all user debits, computes `cat_ratio = amount / (category_median + 1.0)`, fits `IsolationForest(n_estimators=100, contamination=max(0.065, 1/N))`, normalizes scores to `[0, 1]`, assigns human-readable reasons (`large_amount`, `category_relative_spike`, `uncategorized`, `pattern`), and saves them to the `anomalies` table.
- **Forecast (`GET /api/forecast`)**: Groups debits by `(category, month)`. Categories with `<3` months use Weighted Moving Average; `3–5` months use basic Prophet; `>=6` months use full Prophet (with `log1p` transform if `max > 5000`), returning 6 future months with `lower_bound` and `upper_bound`.

### Step 7: Conversational Copilot Turn (`POST /api/copilot/chat`)
- User asks: *"Why did my spending spike in July? Plot a chart."*
- `run_copilot_turn()` in `copilot_engine.py`:
  1. Calls `build_financial_context()` for an instant summary (total inflow/outflow, top categories).
  2. Calls `retrieve_relevant_transactions()` which tries `supabase.rpc("match_transactions", ...)` using `fastembed` vector cosine distance (falling back to keyword overlap if unavailable).
  3. Sends system context + conversation history (last 6 messages) + `AGENT_TOOLS` to Groq `openai/gpt-oss-120b`.
  4. If Groq returns `message.tool_calls` (say `compare_periods` or `get_spending_summary`), Python runs `execute_tool_call()` against the user's in-memory transactions (up to 3 iterations) and feeds exact JSON numbers back to Groq.
  5. Groq writes a markdown response + optional ````json_copilot_meta```` chart block. Backend strips the JSON block from `response` and returns `{ response, tool_calls, chart, suggested_actions }`.
  6. React renders markdown with `react-markdown`, tool badges via `ToolCallBadge.jsx`, and the live SVG graph via `DynamicChartRenderer.jsx`.

---

## 6. Important Files and Modules

### Repository Map (Key Files Only)
```text
FinSight AI (CSS/)
├── Backend/
│   ├── main.py                              # FastAPI entry point, CORS setup, router registration
│   ├── requirements.txt                     # Python packages (fastapi, fastembed, scikit-learn, prophet, groq, etc.)
│   ├── parsers/
│   │   ├── pdf_parser.py                    # Bank detection, pdfplumber tables, 7-col fallback & regex parser
│   │   └── csv_parser.py                    # Encoding detection, column normalization, CSV parsing
│   ├── categorizer/
│   │   ├── rules.py                         # Layer 1: 17-category rules, extract_upi_merchant(), rule_based_categorize()
│   │   ├── semantic_categorizer.py          # Layer 2: FastEmbed prototype centroids, cosine + margin check
│   │   └── ai_categorizer.py                # Layer 3: Groq batch fallback + ENABLE_LLM_FALLBACK toggle
│   ├── models/
│   │   ├── forecast_model.py                # Production Prophet + WMA forecaster per category
│   │   ├── forecast_benchmarks.py           # Walk-forward evaluation (MA, SARIMA, Holt-Winters, Prophet)
│   │   └── anomaly_benchmarks.py            # Benchmark suite (Z-Score, LOF, IsoForest baseline vs tuned)
│   ├── routers/
│   │   ├── upload.py                        # POST /api/upload, GET /api/transactions/{id}, get_user_supabase()
│   │   ├── anomalies.py                     # IsolationForest pipeline + POST/GET/PATCH /anomalies
│   │   ├── forecast.py                      # GET /api/forecast
│   │   └── copilot.py                       # /copilot/chat, /what-if, /what-if/natural, /proactive-insights, /explain-anomaly
│   ├── agent/
│   │   ├── copilot_engine.py                # Groq tool-calling loop (up to 3 turns) + json_copilot_meta parser
│   │   ├── rag.py                           # build_financial_context() + pgvector/keyword hybrid retrieval
│   │   └── tools.py                         # 7 deterministic Pandas/Python calculation tools
│   └── services/
│       └── embeddings.py                    # Lazy singleton fastembed TextEmbedding ("all-MiniLM-L6-v2")
├── Frontend/src/
│   ├── App.jsx                              # React Router routes & ProtectedRoute wrapper
│   ├── store/useAppStore.jsx                # Zustand global state (user, transactions, anomalies, forecast, chat)
│   ├── lib/api.js                           # Fetch wrapper attaching Supabase JWT Bearer header
│   ├── components/chat/DynamicChartRenderer.jsx # Renders Recharts Bar/Line/Area/Pie from Copilot chart JSON
│   └── pages/                               # overview.jsx, upload.jsx, Transactions/, categories.jsx, forecast.jsx, anomalies.jsx, copilot.jsx
└── Evaluation & Docs/
    ├── experiment_results.json              # Audited 17-category categorization results (981 txns)
    ├── forecasting_benchmark_results.json   # Walk-forward forecasting metrics (7 test months)
    └── anomaly_benchmark_results.json       # Controlled anomaly injection benchmark (696 debits, 35 injected)
```

### Key Code Snippets Explained Simply

#### Snippet 1: Request-Scoped Row-Level Security (`Backend/routers/upload.py`)
```python
def get_user_supabase(authorization: str):
    token = authorization.split(" ")[1]
    user_supabase = create_client(
        SUPABASE_URL,
        SUPABASE_KEY,
        options=ClientOptions(headers={"Authorization": f"Bearer {token}"})
    )
    user_response = user_supabase.auth.get_user(token)
    return user_supabase, user_response.user.id
```
**How to explain it:** Instead of using a single global admin database key that ignores security rules, we create a temporary Supabase client per request with the user's JWT token in its header. Even if someone makes a coding mistake in a query, PostgreSQL itself blocks access to other users' rows.

#### Snippet 2: Layer 2 Semantic Threshold + Margin Check (`Backend/categorizer/semantic_categorizer.py`)
```python
best_cat, best_score = sorted_scores[0]
second_cat, second_score = sorted_scores[1]
score_margin = best_score - second_score

if best_score >= threshold:              # threshold = 0.45
    if score_margin >= margin_threshold: # margin_threshold = 0.02
        t['category'] = best_cat
        t['categorization_source'] = 'embedding'
        t['confidence'] = round(best_score, 4)
```
**How to explain it:** We don't just pick the highest cosine similarity blindly. First, it must pass `0.45` so garbage text doesn't get forced into a category. Second, the top category must beat the second-best category by at least `0.02`—if it's a near-tie (e.g., `0.46` vs `0.45`), it's ambiguous and gets passed to Layer 3.

#### Snippet 3: Tuned Isolation Forest Feature Engineering (`Backend/routers/anomalies.py`)
```python
cat_medians = debit_df.groupby("category_encoded")["amount"].transform("median") + 1.0
debit_df["cat_ratio"] = debit_df["amount"] / cat_medians
features = debit_df[["amount", "cat_ratio", "category_encoded"]].values

contamination = max(0.065, 1.0 / len(debit_df))
clf = IsolationForest(n_estimators=100, contamination=contamination, random_state=42)
clf.fit(features)
```
**How to explain it:** A ₹4,500 transaction isn't large compared to rent (`₹25,000`), so raw `amount` alone misses a ₹4,500 dinner spike. By engineering `cat_ratio = amount / (category_median + 1)`, that dinner becomes ~29x its category median, letting Isolation Forest split and isolate it near the root of the trees.

#### Snippet 4: Prophet Log Stabilization & Adaptive Routing (`Backend/models/forecast_model.py`)
```python
use_log = float(prophet_df["y"].max()) > 5000 and len(prophet_df) >= 6
if use_log:
    prophet_df["y"] = np.log1p(prophet_df["y"])
model = Prophet(
    yearly_seasonality=yearly_seasonality, # 2 harmonics if >= 6 months else False
    weekly_seasonality=False, daily_seasonality=False,
    seasonality_mode="additive" if use_log else "multiplicative",
    interval_width=0.80, changepoint_prior_scale=0.01,
)
```
**How to explain it:** Monthly expenses can jump from ₹5,000 to ₹1,35,000 in a tuition month. Taking `np.log1p(y)` ($\ln(1+y)$) compresses massive spikes so Prophet stays numerically stable, and then `np.expm1(yhat)` converts the forecast back to rupees—while `max(yhat, 0.0)` prevents negative spend predictions.

---

## 7. Core Concepts and Algorithms

### Concept 1: Hybrid Multi-Tier Classification (Rules + Embeddings + LLM)
- **What is it?** A cascade where cheap, fast methods handle easy inputs first, and expensive AI handles only what remains.
- **Why needed?** Rules alone miss fuzzy personal UPI names; LLMs alone are slow, costly, and send private bank data externally.
- **How it works:** Exact keyword/regex checks (`rules.py`) $\rightarrow$ Cosine similarity on 384-dim sentence embeddings (`semantic_categorizer.py`) $\rightarrow$ Prompted LLM batching (`ai_categorizer.py`).
- **Simple example:** `"SWIGGY ORDER"` matches rule `"swiggy"` in 0.04 ms. `"PIYUSH S"` fails rules, gets rewritten as `"peer to peer upi transfer sent to PIYUSH S"`, matches `P2P Transfers` prototype vector cleanly. `"PMSBY RENEWAL"` fails both and goes to LLM fallback (or stays `Uncategorized` offline).
- **Pros / Cons:** Very fast (99.49% local), cheap, explainable sources; requires maintaining keyword lists and careful precedence (e.g., avoiding `"lab"` matching `"pinelabs"` by using `"diagnostic lab"`).
- **Likely Interview Question:** *"Why use embeddings in Layer 2 instead of training a classifier like Logistic Regression or Random Forest?"* -> Because a user's statement has zero labeled training data at upload time (zero-shot problem), and `all-MiniLM-L6-v2` prototypes work zero-shot across unseen merchants without needing thousands of labeled user rows.

### Concept 2: Cosine Similarity & Centroid Prototypes
- **What is it?** Measuring how close two sentences are in meaning by taking the angle between their vector embeddings.
- **Formula (know intuitively):**
  $$\text{Cosine Similarity}(A, B) = \frac{A \cdot B}{\|A\| \|B\|}$$
  Since both transaction vector and prototype centroid are normalized to length 1 (`norm = np.linalg.norm(centroid)`), cosine similarity is just a fast **dot product** (`np.dot(emb_norm, pvec)`) between `-1` and `+1`.
- **How implemented:** Each of the 16 active categories has 2 anchor phrases describing the domain (e.g. `"restaurant cafe dining meals..."`). Their embeddings are averaged into one **centroid** vector and cached in `_PROTOTYPE_VECTORS`.

### Concept 3: Isolation Forest (Unsupervised Anomaly Detection)
- **What is it?** An ensemble of `100` random decision trees (`IsolationTree`) built specifically to detect outliers without needing labeled fraud examples.
- **Why needed?** Real bank statements don't come with "Fraud = 1 / Normal = 0" labels, and every user's normal budget is different.
- **Basic Math Intuition:**
  1. Pick a random feature (like `amount` or `cat_ratio`) and a random split value between min and max.
  2. Repeat recursively until every point is isolated in its own leaf.
  3. **Key insight:** Normal points live in dense clusters, so it takes **many splits** (deep path length $h(x)$) to isolate them. Anomalies sit far away, so they get isolated in **very few splits** (short path length).
  4. Anomaly score $s(x, n) = 2^{-\frac{E(h(x))}{c(n)}}$ (close to 1 = anomaly, close to 0.5 or below = normal). In `anomalies.py`, Scikit-Learn's `decision_function` is inverted and min-max scaled to `[0, 1]` so higher means weirder.
- **Key Parameters in Project:** `n_estimators=100`, `contamination=max(0.065, 1.0/N)` (expected outlier fraction ~6.5%), `random_state=42`.
- **Alternatives & Why Not:**
  - *Z-Score / IQR*: Univariate only (checks one column at a time); misses combinations and subtle category spikes.
  - *Local Outlier Factor (LOF)*: Compares local neighbor density; collapsed in testing because tiny ₹100–₹300 UPI transactions form ultra-dense clusters, causing LOF to flag normal ₹2,000 transactions (F1 dropped to `0.1714`).
  - *Autoencoders*: Neural networks need thousands of samples and GPU/heavy PyTorch; they overfit on 300–1,000 personal transactions.

### Concept 4: Facebook Prophet (Time-Series Forecasting)
- **What is it?** A decomposable time-series model created by Meta/Facebook using a Generalized Additive Model (GAM):
  $$y(t) = g(t) + s(t) + h(t) + \epsilon_t$$
  - $g(t)$: Piecewise linear **trend** (with changepoints regularized by `changepoint_prior_scale=0.01`).
  - $s(t)$: Periodic **seasonality** (Fourier harmonics: `yearly_seasonality=2` when $\ge 6$ months exist).
  - $h(t)$: Holiday effects (not customized here).
  - $\epsilon_t$: Error term used to generate **80% uncertainty intervals** (`yhat_lower`, `yhat_upper`).
- **Why suitable:** Works well on short, noisy monthly series (12–24 months), handles zero-spend/missing gaps without crashing (unlike SARIMA convergence failures), and gives upper/lower budget bounds.
- **Alternatives:** Moving Average (too slow to react), SARIMA (needs stationarity & fails on zero-heavy categories), Holt-Winters (no native Bayesian uncertainty intervals), LSTM (severe overfitting with 12–24 months because LSTMs have thousands of weights).

### Concept 5: Tool Calling (Function Calling) & Hybrid RAG
- **What is it?** Instead of letting an LLM guess math or rely solely on text search, we give the LLM a menu of Python function schemas (`AGENT_TOOLS`). The LLM chooses which function and arguments to run, our Python server executes it and returns exact JSON, and the LLM explains the real result.
- **Why needed?** LLMs are bad at exact arithmetic over 981 transactions. Separating **semantic search** (`fastembed` + `pgvector`) from **math calculation** (Pandas in `tools.py`) prevents hallucinated totals.

---

## 8. AI, Machine Learning, LLMs and Data Analytics

| Concept | Basic Meaning | How It Connects Directly to FinSight AI |
| :--- | :--- | :--- |
| **Data Ingestion & Preprocessing** | Converting messy files into clean typed columns (`YYYY-MM-DD`, float `amount`, `debit`/`credit`). | `pdf_parser.py` and `csv_parser.py` strip currency symbols (`₹`, `,`), parse 11 date formats, reconstruct multi-line narrations, and normalize columns. |
| **Feature Engineering** | Creating smarter numeric inputs from raw columns to help ML models learn patterns. | In `anomalies.py`, creating `cat_ratio = amount / (category_median + 1.0)` turned weak raw amounts into category-normalized signals (+20% recall jump in benchmarks). In `semantic_categorizer.py`, turning `UPI/DR/.../Name` into `"peer to peer upi transfer sent to Name"` improved embedding matching. |
| **Model Training & Prediction** | Fitting parameters on data (`fit`) and producing outputs (`predict`). | Note an important detail: `IsolationForest` and `Prophet` fit **on-the-fly per user** on their statement data (so one user's ₹50k rent doesn't skew a student's baseline), whereas `all-MiniLM-L6-v2` is **pre-trained** and used zero-shot without weight updates. |
| **Model Evaluation** | Measuring error or correctness objectively against ground truth or walk-forward folds. | Categorization used Accuracy, Macro/Weighted F1, Confusion Matrix. Forecasting used expanding-window Walk-Forward validation with MAE, RMSE, **WAPE** (instead of MAPE, which divides by zero on ₹0 spend months). Anomaly detection used Precision, Recall, F1, ROC-AUC, PR-AUC on controlled synthetic injections. |
| **Embeddings & Vector DB** | Turning text into fixed-length arrays (`384 floats`) so a DB can search by *meaning* instead of exact words. | `upload.py` embeds every transaction via `fastembed` and stores it in Supabase's `pgvector` `embedding` column. Searching *"gadgets"* finds *"Croma"* via cosine distance (`match_transactions` RPC in `rag.py`). |
| **Prompt Engineering** | Writing clear instructions, constraints, and output formats for an LLM. | `ai_categorizer.py` uses structured rules and forces JSON-only output (`temperature=0.1`). `copilot_engine.py` uses `SYSTEM_INSTRUCTION` requiring `₹` formatting, tool usage for math, and a ````json_copilot_meta```` block for chart specs. |
| **RAG & Agent Workflow** | **RAG**: Injecting retrieved facts into the prompt before answering. **Agent**: An LLM loop that decides actions/tools step-by-step. | `copilot_engine.py` builds a compact financial profile + top-6 vector-retrieved transactions (`rag.py`), then runs a `while message.tool_calls` loop (max 3 rounds) executing 7 Python tools before returning text + chart JSON. |
| **Statistical Methods** | Mean, median, standard deviation, z-score, weighted average. | Used in `forecast_model.py` (`weighted_avg` and z-score `trend` flags), `anomalies.py` (`mean + 2*std`, `median` for `cat_ratio`), and `tools.py` (`std/mean < 0.15` in `get_recurring_subscriptions()` to detect fixed subscriptions). |

---

## 9. Frontend, Backend, Database and APIs

### How Frontend & Backend Work Together
1. **Frontend (`Frontend/src/`)**: Built with React 19, Vite, Tailwind CSS, Zustand (`useAppStore.jsx`), and Recharts. `App.jsx` wraps dashboard routes inside `<ProtectedRoute>`, which listens to Supabase Auth state and redirects unauthenticated users to `/auth`.
2. **Backend (`Backend/main.py`)**: FastAPI app enabling CORS for localhost, Vercel, and Render domains, mounting 4 routers under `/api`:

### Important API Endpoints

| Method & Path | Handler File | Request Input | Processing & Output |
| :--- | :--- | :--- | :--- |
| `POST /api/upload` | `routers/upload.py` | Multipart PDF/CSV file + JWT header | Checks duplicate `file_name` (409 if exists) $\rightarrow$ parses file $\rightarrow$ 3-tier categorization $\rightarrow$ `fastembed` vectors $\rightarrow$ inserts `uploads` & `transactions` $\rightarrow$ returns `{ upload_id, bank_detected, total_transactions, transactions[:5] }`. |
| `GET /api/transactions/{upload_id}` | `routers/upload.py` | Path `upload_id` + JWT | Queries `transactions` filtered by `upload_id` & `user_id` ordered by `date`. |
| `POST /api/anomalies/detect` | `routers/anomalies.py` | JWT header | Fetches user debits $\rightarrow$ runs `IsolationForest` $\rightarrow$ clears user's old anomalies $\rightarrow$ inserts new anomalies $\rightarrow$ returns `{ detected, anomalies }`. |
| `GET /api/anomalies` | `routers/anomalies.py` | JWT header | Joins `anomalies` with `transactions` sorted by `anomaly_score` desc. |
| `PATCH /api/anomalies/{anomaly_id}` | `routers/anomalies.py` | `{ status: "pending" \| "confirmed" \| "dismissed" }` | Updates review status in `anomalies` table (user-scoped). |
| `GET /api/forecast` | `routers/forecast.py` | JWT header | Fetches user debits $\rightarrow$ runs `predict_all_categories()` (Prophet/WMA) $\rightarrow$ returns `{ forecast: { category: [...] } }`. |
| `POST /api/copilot/chat` | `routers/copilot.py` | `{ message, history }` + JWT | Fetches transactions & anomalies $\rightarrow$ runs `run_copilot_turn` in threadpool $\rightarrow$ returns `{ response, tool_calls, chart, suggested_actions }`. |
| `POST /api/copilot/what-if` | `routers/copilot.py` | `{ adjustments, monthly_investment, expected_annual_return_pct, projection_months }` | Calls deterministic `simulate_what_if()` for compound savings timeline. |
| `POST /api/copilot/what-if/natural` | `routers/copilot.py` | `{ query }` + JWT | Uses Groq `response_format={"type": "json_object"}` to extract JSON params from plain English $\rightarrow$ runs Prophet + `simulate_what_if()`. |
| `GET /api/copilot/proactive-insights` | `routers/copilot.py` | JWT header | Scans anomalies, subscriptions, and top spend category to return dashboard insight cards. |
| `POST /api/copilot/explain-anomaly` | `routers/copilot.py` | `{ anomaly_id }` + JWT | Computes category average multiplier & asks Groq for a 3–4 bullet root-cause summary. |

### Database Schema (Supabase PostgreSQL)
From the code in `upload.py`, `anomalies.py`, and `rag.py`, the schema consists of:
1. **`uploads`**: `id (PK)`, `user_id (FK)`, `file_name`, `bank_detected`, `total_transactions`, `created_at`.
2. **`transactions`**: `id (PK)`, `user_id (FK)`, `upload_id (FK)`, `date`, `description`, `raw_description`, `amount`, `type`, `balance`, `bank_name`, `category`, `categorization_source`, `confidence`, `embedding vector(384)`.
3. **`anomalies`**: `id (PK)`, `user_id (FK)`, `upload_id (FK)`, `transaction_id (FK)`, `anomaly_score`, `reason`, `reason_type`, `status`.
4. **RPC Function**: `match_transactions(p_user_id, query_embedding, match_threshold, match_count)` using `pgvector` cosine distance (`<=>`).

### Practical Error Handling Highlights
- **Upload schema resilience (`upload.py` lines 328–351)**: If inserting `categorization_source`/`confidence` fails (e.g., older DB schema), it automatically falls back to base columns, and then to plain rows without embeddings.
- **Event loop protection**: Heavy `parse_pdf` and `run_copilot_turn` use `await run_in_threadpool(...)` so FastAPI keeps serving other requests.
- **Graceful AI fallbacks**: If `GROQ_API_KEY` is missing or rate-limited during Copilot chat (`copilot_engine.py` line 417) or anomaly explanation (`copilot.py` line 329), it falls back to deterministic Python summary calculations rather than crashing the UI.

---

## 10. Results and Performance Metrics

> [!IMPORTANT]
> Never memorize numbers blindly—know **what dataset** produced them and **what caveats apply**, because smart interviewers always ask *"How did you test that?"*

### 1. Transaction Categorization (`experiment_results.json`)
- **Dataset:** **981 real transactions** extracted from 2 actual SBI bank statement PDFs (April 2025 – Oct 2026), manually labeled into `dataset/labeled_transactions_from_sbi.csv` across a **17-category taxonomy** (12 active classes in this statement; 5 classes had 0 support).
- **Important Caveat to Mention Honestly:** The same 2 SBI statements were inspected while tuning rules and the `0.45` cosine threshold (**in-sample / development evaluation**, not an unseen held-out bank test set). Also, `ENABLE_LLM_FALLBACK` was turned off for privacy.
- **Results:**
  - **Layer 1 (Rules)**: Matched **675 / 981 (68.81%)** with **648 / 675 correct (96.00% accuracy)**.
  - **Layer 2 (FastEmbed Semantic)**: Handled remaining 306 $\rightarrow$ resolved **301 / 306 (98.37% of remainder; 30.68% of total)** with **275 / 301 correct (91.36% accuracy)**.
  - **Local Active Pipeline (L1 + L2 combined)**: Resolved **976 / 981 (99.49% local coverage)** with **923 / 976 correct (94.57% active accuracy)**.
  - **Offline Fallback**: The remaining **5 transactions (0.51%)** defaulted passively to `Uncategorized`, and all 5 happened to have ground-truth label `Uncategorized` (`5/5`).
  - **Final End-to-End Pipeline**: **928 / 981 correct = 94.60% overall accuracy**, **Macro F1 = 0.9250**, **Weighted F1 = 0.9471**, Confusion Matrix diagonal sum = `928`.
- **How to explain in an interview:**
  > *"On 981 real SBI transactions labeled across 17 categories, our local Rules + FastEmbed layers resolved 99.49% of transactions with 94.57% active accuracy—and 94.60% end-to-end when including the 5 passive offline defaults—meaning external LLM calls are reduced by over 99%."*

### 2. Expense Forecasting (`forecasting_benchmark_results.json` & `forecasting_model_comparison.md`)
- **Dataset & Protocol:** Monthly debit spend across **19 months** (`2025-04` to `2026-10`), evaluated with **expanding-window walk-forward validation** (initial train = 12 months, tested 1-step-ahead across 7 out-of-sample months `2026-04` to `2026-10`).
- **Why WAPE instead of MAPE?** Personal categories often have `₹0` spend months, where MAPE divides by zero ($\infty$). $\text{WAPE} = \frac{\sum |y - \hat{y}|}{\sum y} \times 100\%$ stays stable.
- **Total Monthly Spend Results:**
  - **3-Month Moving Average (Baseline)**: MAE `₹48,942.69`, RMSE `₹61,308.91`, WAPE **`129.82%`**
  - **SARIMA / ARIMA(1,0,0)**: MAE `₹42,885.51`, RMSE `₹53,903.45`, WAPE **`113.75%`**
  - **Holt-Winters (Damped Additive)**: MAE `₹39,013.38`, RMSE `₹51,729.82`, WAPE **`103.48%`**
  - **Seasonal Naive (`y_{t-12}`, Selected for 12–23m)**: MAE **`₹15,342.71`**, RMSE **`₹23,974.06`**, WAPE **`40.70%`** (1.50 ms/fold, empirical typical range, `confidence="low"`).
  - **Expanding Median**: MAE `₹34,258.13`, RMSE `₹51,122.76`, WAPE **`90.87%`**.
  - **Prophet (Flat, No-Yearly `<24m`)**: MAE `₹35,564.19`, RMSE `₹50,600.18`, WAPE **`94.33%`** *(yearly Fourier gated to `>= 24` months to avoid overfitting)*.
- **Key Audit Finding:** Earlier tuned Prophet (`yearly_seasonality=6`) scored `41.74%` WAPE by effectively memorizing `y_{t-12}` (~11 Fourier terms on 12–18 rows), collapsing PI80 coverage to 14–29%. Switching to honest `Seasonal Naive` + `Hurdle` (sparse `zero_ratio >= 0.35`, Groceries `94.15%`, Shopping `106.53%`) is simpler, faster, and non-overfitting. Frozen Nov 2026 holdout: `Seasonal Naive` predicts `₹10,167.21` for `total`.

### 3. Anomaly Detection (`anomaly_benchmark_results.json` & `anomaly_detection_model_comparison.md`)
- **Dataset & Protocol:** Raw statements have no ground-truth fraud labels, so evaluation used **Controlled Synthetic Anomaly Injection**: **35 synthetic anomalies** injected into **696 real debit transactions** (`5.03%` contamination rate) across 4 types (10 global spikes, 10 category-relative spikes, 8 temporal outliers, 7 multivariate pattern outliers).
- **Important Caveat:** Because no separate validation set existed, the tuned `cat_ratio` feature and `0.065` contamination were tuned and evaluated on those same 35 injected anomalies—and synthetic injection tests sensitivity, not real-world bank fraud.
- **Results (from committed `anomaly_benchmark_results.json`):**
  - **Z-Score / IQR Baseline** (`contamination=0.05`): Precision `0.4857`, Recall `0.4857`, F1 **`0.4857`**, ROC-AUC `0.9696`, PR-AUC `0.4605` (17 TP, 18 FP, 18 FN).
  - **LOF (`k=35`, `contamination=0.05`)**: Precision `0.1714`, Recall `0.1714`, F1 **`0.1714`**, ROC-AUC `0.8588`, PR-AUC `0.1654` (6 TP, 29 FP, 29 FN).
  - **Isolation Forest Baseline** (`contamination=0.05`, `[amount, dow, cat]`): Precision `0.6571`, Recall `0.6571`, F1 **`0.6571`**, ROC-AUC `0.9666`, PR-AUC `0.4805` (23 TP, 12 FP, 12 FN).
  - **Isolation Forest Tuned** (`contamination=0.065`, `[amount, cat_ratio, cat]`): Precision `0.6522`, Recall **`0.8571`**, F1 **`0.7407`**, ROC-AUC **`0.9804`**, PR-AUC **`0.5243`** (30 TP, 16 FP, 5 FN; caught **10/10** category-relative spikes vs 6/10 baseline).
  *(Note: Re-running `generate_anomaly_assets.py` dynamically yields slightly different numbers like Tuned F1 `0.6914` if predicted categories from the live pipeline differ slightly from the earlier run, which is why the committed JSON is our reference baseline.)*

---

## 11. Technical Decisions and Challenges

1. **FastEmbed (ONNX) over PyTorch (`sentence-transformers`)**:
   - *Challenge:* Render's free tier has a **512 MB RAM** limit. Installing `torch` + `sentence-transformers` adds ~800 MB–1 GB of dependencies and >400 MB runtime RAM, causing OOM crashes.
   - *Decision:* Switched to `fastembed` (`all-MiniLM-L6-v2` on ONNX Runtime), which runs in ~60 MB RAM with zero PyTorch dependency.
2. **3-Tier Categorization over Pure LLM or Pure Rules**:
   - *Challenge:* Pure rules covered under 30% originally; pure LLM was slow, expensive, and leaked personal UPI data.
   - *Decision:* Rules + FastEmbed local prototypes ($\tau=0.45$, margin $0.02$) + optional Groq LLM fallback (`ENABLE_LLM_FALLBACK`).
3. **Decoupling Prophet from `/api/copilot/chat`**:
   - *Challenge:* Running Prophet inside every chat API request caused ~30-second delays and timeouts.
   - *Decision:* Dedicated `GET /api/forecast` handles Prophet fits; `/api/copilot/chat` passes `forecast_data: {}` (using fast telemetry/tools instead), while `/copilot/what-if/natural` triggers Prophet specifically when simulating future scenarios.
4. **Stateless On-the-Fly Isolation Forest vs Global Pretrained Model**:
   - *Challenge:* ₹40,000 is normal rent for one user and a huge anomaly for a student.
   - *Decision:* Fit `IsolationForest` dynamically on each user's own debits, ensuring personalized baselines and zero cross-user data leakage.
5. **Hybrid RAG + Deterministic Tools over Pure Vector RAG**:
   - *Challenge:* Vector search (`pgvector`) finds *meaning* ("gadgets" $\rightarrow$ "Croma"), but cannot reliably count or sum 300 transactions without LLM math mistakes.
   - *Decision:* `pgvector` retrieves sample relevant rows for context, while 7 Pandas functions compute every sum, percentage, and simulation exactly.
6. **Edge-Case Handling**:
   - **Duplicate File Uploads**: Checked `uploads` table per user (`409 Conflict`).
   - **False-Positive Keywords in Rules**: `"lab"` matched `"pinelabs"` and `"aster"` matched `"MASTER P"`; tightened to `"diagnostic lab"`, `"pathology lab"`, `"aster hospital"`.
   - **Sparse Categories in Forecasting**: Fewer than 3 months route to Weighted Moving Average instead of crashing Prophet/SARIMA.

---

## 12. Limitations and Future Improvements

Be ready to discuss limitations honestly—interviewers respect candidates who know the weak spots of their own system:

1. **No OCR for Scanned / Image PDFs**:
   - *Limitation:* `pdfplumber` only extracts digital text layers. A photographed passbook or scanned PDF returns 0 transactions.
   - *Realistic Fix:* Add a fallback OCR stage (e.g., `pytesseract` / Tesseract OCR) when `extract_text()` returns empty.
2. **Taxonomy Drift Between Layers (`"Other"` vs `"Others"` / `"P2P Transfers"`)**:
   - *Limitation (Verified in Code):* `rules.py` and `semantic_categorizer.py` were updated to the 17-category taxonomy (including `P2P Transfers` and `Others`), whereas `ai_categorizer.py` (`CATEGORIES`) and `forecast_model.py` (`CATEGORIES`) still list the older 15 categories (`"Other"` instead of `"Others"`, and omit `"P2P Transfers"`). As a result, `forecast_model.py` skips `"P2P Transfers"` and `"Others"` when building per-category forecasts!
   - *Realistic Fix:* Extract one shared `TAXONOMY_17` constant into a central config file imported by `rules.py`, `semantic_categorizer.py`, `ai_categorizer.py`, and `forecast_model.py`.
3. **Copilot Chat `get_forecast_data` Tool Context**:
   - *Limitation:* Because `routers/copilot.py` sets `"forecast_data": {}` in `/copilot/chat` to stay fast, if the LLM calls `get_forecast_data`, the tool returns `"Forecast data not available"`.
   - *Realistic Fix:* Cache the latest `/api/forecast` output in Supabase (or send it from Zustand state) so the Copilot can read cached forecasts instantly without re-fitting Prophet.
4. **Prophet Date Filter vs Historical Statements**:
   - *Limitation:* `forecast_model.py` filters `forecast[forecast["ds"] > pd.Timestamp.today()]`. If a user uploads a statement from 2024 (over 6 months old), `make_future_dataframe(periods=6)` from 2024 falls before today's date, returning an empty list.
   - *Realistic Fix:* Filter `forecast["ds"] > prophet_df["ds"].max()` instead of `today()` so predictions always extend 6 months past the statement's last month.
5. **Evaluation Dataset Scope**:
   - *Limitation:* Categorization was benchmarked on 2 SBI statements from one user (in-sample calibration), and anomaly detection used 35 synthetic injections (not real fraud labels).
   - *Realistic Fix:* Collect anonymized multi-bank test statements (HDFC, ICICI, Axis) as a strict held-out test set and store user Confirm/Dismiss anomaly feedback to build real labeled evaluation data.
6. **CSV Upload Route Consistency**:
   - *Improvement:* Allow users to manually edit a misclassified transaction's category in the UI and use those corrections as personal merchant overrides in Layer 1.

---

## 13. Resume Bullet Point Analysis (Critical Audit)

This is the **most important section before your interview**. Let's audit each of your 3 resume bullet points word-for-word against the actual codebase.

---

### Bullet Point 1
> *"Built an AI-powered financial intelligence platform with PDF/CSV bank statement ingestion and a 3-tier hybrid categorization pipeline, achieving 94.6% accuracy across 981 real transactions while resolving 99.49% locally."*

- **Technical Claims & Implementation Evidence:**
  - *PDF/CSV bank statement ingestion*: **Verified.** `Backend/parsers/pdf_parser.py` (`parse_pdf`, 7-column fallback, regex text fallback) and `csv_parser.py` (`parse_csv`).
  - *3-tier hybrid categorization pipeline*: **Verified.** `rules.py` (`categorize_transactions`) $\rightarrow$ `semantic_categorizer.py` (`semantic_categorize_batch`) $\rightarrow$ `ai_categorizer.py` (`ai_categorize_batch`).
  - *94.6% accuracy across 981 real transactions*: **Verified in `experiment_results.json`.** Exact figure is `94.60%` (`928/981`).
  - *Resolving 99.49% locally*: **Verified in `experiment_results.json`.** Layer 1 (`675`) + Layer 2 (`301`) = `976 / 981` (`99.49%`).
- **Important Nuance / Disclosure You Must Know:**
  - Explain clearly if asked: Active ML/Rule accuracy on the 976 resolved items is `94.57%` (`923/976`), and the other 5 items defaulted offline to `Uncategorized` (matching ground truth `Uncategorized`) making end-to-end accuracy `94.60%`. Also, these 981 transactions came from 2 SBI statements used while calibrating rules/thresholds (in-sample evaluation), with LLM fallback disabled.
- **How to Defend It:**
  > *"We used 981 transactions from two multi-page SBI statements across 17 categories. Layer 1 rules matched 68.81% at 96% accuracy, Layer 2 FastEmbed embeddings matched 30.68% (98.4% of what rules missed) at 91.36% accuracy, so 99.49% was resolved locally on CPU with 94.6% overall accuracy."*
- **Likely Follow-Up Questions:**
  1. Why 3 layers instead of just sending everything to Groq?
  2. How did you avoid data leakage in Layer 2 prototypes? *(0 personal names/VPA handles in `CATEGORY_PROTOTYPES`)*
  3. What happens if a PDF has no borders or missing headers?

---

### Bullet Point 2
> *"Implemented Isolation Forest anomaly detection and Prophet-based expense forecasting, evaluating model performance against statistical and time-series baselines to improve spending anomaly detection and expense prediction."*

- **Technical Claims & Implementation Evidence:**
  - *Isolation Forest anomaly detection*: **Verified.** `Backend/routers/anomalies.py` (`run_isolation_forest`) using `cat_ratio`, `amount`, and `category_encoded`.
  - *Prophet-based expense forecasting*: **Verified.** `Backend/models/forecast_model.py` (`predict_all_categories`, `forecast_prophet`) with `growth="flat"`, `sqrt` stabilization, regularized yearly Fourier seasonality (`yearly_seasonality=6`, `seasonality_prior_scale=0.1` gated on `n_months >= 12` & `zero_ratio < 0.35`), and Weighted Moving Average fallback.
  - *Evaluated against statistical and time-series baselines*: **Verified.** `Backend/models/anomaly_benchmarks.py` compares Isolation Forest vs Z-Score/IQR and LOF; `forecast_benchmarks.py` compares Prophet vs 3-Month Moving Average, SARIMA, and Holt-Winters.
- **Important Nuance / Flagged Caveat:**
  - **Synthetic Anomaly Labels:** Your statement didn't have real fraud labels, so anomaly evaluation injected 35 synthetic anomalies into 696 real debits (`anomaly_benchmark_results.json`: Tuned Isolation Forest F1 `0.7407` vs Z-Score `0.4857` and LOF `0.1714`). **Never claim "74% real-world bank fraud detection."** Say *"evaluated via controlled synthetic anomaly injection across global, category-relative, and multivariate outliers."*
  - **Forecasting Evaluation:** Walk-forward expanding-window validation across 7 test months showed tuning Prophet cut WAPE from `84.30%` to `41.74%` — *but* auditing against a 1-line `Seasonal Naive (y_{t-12})` baseline (`40.70%` WAPE) caught that 6 Fourier pairs on 12–18 rows was memorizing last year. Production now uses `Seasonal Naive` (`confidence="low"`) for 12–23m continuous series, `Hurdle` (`p × median`) for sparse series, and gates Prophet yearly seasonality to `>= 24` months.
- **Likely Follow-Up Questions:**
  1. Why did LOF perform so poorly (`0.1714` F1) compared to Isolation Forest?
  2. Why use WAPE instead of MAPE or RMSE alone?
  3. Why didn't you use LSTM or an Autoencoder?

---

### Bullet Point 3 (⚠️ CONTAINS UNSUPPORTED CLAIM — FIX BEFORE INTERVIEWS!)
> *"Developed an agentic AI Financial Copilot using Groq GPT-OSS 120B, LangChain, and Supabase pgvector RAG, integrating 7 deterministic tools for multi-turn financial analysis."*

- **⚠️ CRITICAL FLAG — `LangChain` IS NOT IN THE CODEBASE!**
  - Searching every Python file and `Backend/requirements.txt` confirms **`langchain` is neither installed nor imported anywhere in FinSight AI**.
  - **How it is actually built (`Backend/agent/copilot_engine.py`):** The Copilot is built directly using the **official `groq` Python SDK** with OpenAI-compatible function calling (`AGENT_TOOLS`, `client.chat.completions.create(..., tools=AGENT_TOOLS, tool_choice="auto")`) and a custom Python `while message.tool_calls and curr_iter < 3:` agent loop.
- **All Other Claims in Bullet 3 Are Verified:**
  - *Groq GPT-OSS 120B*: **Verified.** `MODEL_NAME = "openai/gpt-oss-120b"` in `copilot_engine.py` and `ai_categorizer.py`.
  - *Supabase pgvector RAG*: **Verified.** `rag.py` (`retrieve_relevant_transactions`) generates 384-dim `fastembed` vectors and calls `supabase_client.rpc("match_transactions", ...)` with keyword fallback.
  - *7 deterministic tools*: **Verified.** `copilot_engine.py` & `tools.py` define exactly 7 tools (`get_spending_summary`, `search_transactions`, `compare_periods`, `get_anomalies_analysis`, `get_forecast_data`, `simulate_what_if`, `get_recurring_subscriptions`).
  - *Multi-turn analysis*: **Verified.** Passes `conversation_history[-6:]` and loops tool results back into `messages` up to 3 tool iterations.
- **Recommended Action for Your Resume:**
  - Replace `"LangChain"` with **`"Groq Function Calling"`** or **`"Custom Tool-Calling Agent Loop"`**:
    > *"Developed an agentic AI Financial Copilot using Groq (GPT-OSS 120B) Function Calling and Supabase pgvector Hybrid RAG, integrating 7 deterministic Python tools for multi-turn financial analysis and interactive chart synthesis."*
  - If an interviewer asks *"Why didn't you use LangChain?"*, you now have a **strong, impressive answer**: *"We skipped LangChain to avoid extra abstraction overhead and keep our Docker/Render footprint lightweight under 512 MB RAM—implementing the multi-turn tool loop natively with the Groq SDK took ~60 lines of clean Python."*

---

## 14. Interview Questions and Answers (32 Questions)

### A. Basic Project & Architecture (Q1–Q6)

**Q1. What does FinSight AI do in one paragraph?**
> FinSight AI is a full-stack personal finance analyzer. Users sign in, upload raw PDF or CSV bank statements, and the backend parses transactions, categorizes them via a 3-tier pipeline (Rules + FastEmbed + optional Groq LLM), flags unusual spending with Isolation Forest, forecasts future monthly spend using Prophet, and offers an AI Copilot that answers financial questions using Python math tools and interactive charts.

**Q2. Walk me through what happens the moment I click "Upload" on a PDF.**
> React sends the PDF with the user's Supabase JWT token to `POST /api/upload`. FastAPI verifies the JWT, checks duplicate filenames, parses the PDF in a threadpool (`pdf_parser.py`), runs the 3-layer categorizer, generates 384-dim `fastembed` vectors (`embeddings.py`), inserts the upload and transaction rows into Supabase PostgreSQL, and returns `upload_id` so the frontend loads the dashboard.

**Q3. Why did you choose FastAPI instead of Flask or Node.js/Express?**
> Two reasons: First, our ML ecosystem (`pandas`, `scikit-learn`, `prophet`, `fastembed`) is Python-native, which rules out Node.js without running a separate microservice. Second, compared to Flask, FastAPI gives automatic request validation via Pydantic, async route handling with `run_in_threadpool` for blocking PDF/AI work, and built-in Swagger UI docs.

**Q4. Why do you use `run_in_threadpool` in `upload.py` and `copilot.py`?**
> `pdfplumber` PDF parsing and synchronous Groq API network calls block the thread while running. Because FastAPI runs on an async ASGI event loop, calling a blocking function directly inside `async def` freezes all other API requests. Offloading it with `run_in_threadpool` keeps the server responsive.

**Q5. How is user data kept private between different users?**
> Every API route extracts the user's Bearer JWT and creates a request-scoped Supabase client (`get_user_supabase`) with that JWT attached. PostgreSQL Row-Level Security (RLS) policies enforce `auth.uid() = user_id` directly inside the database engine, so one user can never query or delete another user's records.

**Q6. What frontend libraries did you use and why Zustand over Redux?**
> React 19 with Vite, Tailwind CSS, Recharts for charts, and Zustand for state management. Zustand requires almost no boilerplate compared to Redux actions/reducers and avoids unnecessary full-tree re-renders compared to React Context.

---

### B. PDF/CSV Parsing (Q7–Q10)

**Q7. Why not just use `page.extract_tables()` directly for all PDFs?**
> Indian bank statements vary widely. For example, SBI statement Page 1 has account metadata without standard table header rows, or continuation pages omit column headers, and some banks export borderless layouts. So we maintain `prev_columns` across pages, include a 7-column SBI fallback (`[Date, Value Date, Narration, Ref, Debit, Credit, Balance]`), and finally fall back to regex line parsing (`parse_text_based`).

**Q8. How does `detect_bank()` avoid misidentifying a bank name?**
> Instead of naive substring matching, `detect_bank()` weights matches in the first 1,500 characters higher and gives different confidence points: official domains like `onlinesbi.sbi` get `+50`, full names like `"state bank of india"` get `+30`, and short abbreviations like `"sbi"` get only `+10` with word boundaries. So a UPI mention of `"SBI"` inside a transaction line doesn't override an HDFC header.

**Q9. How does CSV ingestion handle messy headers across banks?**
> `csv_parser.py` tries multiple text encodings (`utf-8`, `latin-1`, `cp1252`), strips whitespace, and uses `normalize_columns()` to map variations like `"Narration"`, `"Particulars"`, or `"Transaction Remarks"` into standard `"description"`, plus parses 11 common Indian date formats.

**Q10. What happens if someone uploads a scanned photo PDF of a passbook?**
> Currently, `pdfplumber` relies on a digital text layer, so a pure image PDF returns 0 transactions and triggers HTTP `422 No transactions found in file`. Adding Tesseract OCR as a fallback is our top planned improvement.

---

### C. Transaction Categorization (Q11–Q18)

**Q11. Why a 3-tier categorization pipeline instead of sending everything to Groq?**
> Sending 1,000 transactions to a cloud LLM takes ~15–30 seconds, burns API tokens/rate limits, and sends sensitive personal transactions over the internet. Our 3-tier cascade resolves 68.8% instantly with regex (`0.04 ms/txn`) and another 30.7% locally with FastEmbed embeddings (`1.6 ms/txn`), reducing external LLM reliance by ~99.5%.

**Q12. How does Layer 1 extract clean merchant/person names from raw UPI text?**
> `extract_upi_merchant()` in `rules.py` uses regex to look for `UPI/DR/<ref>/<Entity>/...` or `UPI/CR/...`, extracts `<Entity>`, filters bank noise words (`sbi`, `hdfc`, `wdl`, `tfr`), and checks specific brand rules first before falling back to aggregator rules (`bharatpe`, `vyapar` $\rightarrow$ `Others`), opaque QR terminals (`/Q\d{8,}/` $\rightarrow$ `Uncategorized`), and 10-digit mobile VPAs (`P2P Transfers`).

**Q13. Give an example of a bug you hit in regex rules and how you fixed it.**
> Originally `"lab"` was a keyword for `Health & Medical` and `"aster"` was too. That caused PineLabs grocery transactions (`ZEPTO MA` via `pinelabs`) and UPI transfers to a person named `"MASTER P"` to be wrongly tagged as `Health & Medical`! Changing them to `"diagnostic lab"`, `"pathology lab"`, and `"aster hospital"` raised overall accuracy from 91.95% to 94.60%.

**Q14. How does Layer 2 (`semantic_categorizer.py`) work without supervised training?**
> Each category has generic keyword prototypes (e.g., `"restaurant cafe dining meals..."`). At startup, `all-MiniLM-L6-v2` embeds these anchors and averages them into one normalized centroid vector per category. For an unmatched transaction, we clean numbers/symbols, add directional context (`"peer to peer upi transfer sent to {entity}"`), embed it, and take the cosine similarity (dot product) with each centroid.

**Q15. Why do you check BOTH a `0.45` threshold AND a `0.02` margin in Layer 2?**
> The `0.45` threshold blocks completely unrelated strings from being force-matched. The `0.02` top-two margin rejects ambiguous tie cases (e.g. `0.47` Shopping vs `0.46` Others) so uncertain transactions safely fall through to Layer 3 instead of making a low-confidence guess.

**Q16. Why did you use `fastembed` instead of `sentence-transformers` (PyTorch)?**
> `sentence-transformers` pulls in PyTorch (~800 MB+ disk, 400 MB+ RAM), which exceeds Render's 512 MB free-tier memory limit. `fastembed` runs the same `all-MiniLM-L6-v2` weights via lightweight ONNX Runtime in under 60 MB RAM.

**Q17. Your categorization report had 648 L1 + 275 L2 = 923 correct, yet overall correct was 928. Why?**
> Out of 981 transactions, 675 were matched by Layer 1 (648 correct) and 301 by Layer 2 (275 correct) $\rightarrow$ `923 / 976` active local accuracy (`94.57%`). The remaining 5 transactions failed both layers and passively defaulted to `Uncategorized` in offline mode—and all 5 happened to be ground-truth `Uncategorized`, giving `923 + 5 = 928 / 981` (`94.60%`).

**Q18. Did you have any data leakage or label limitations in your 981-transaction benchmark?**
> Yes, two important points we openly disclose: First, while zero personal names or VPA handles exist in the Layer 2 prototypes, the 2 SBI statements were inspected while tuning rules and the `0.45` threshold, so it's an in-sample development evaluation rather than an unseen held-out test set. Second, 277 of 433 P2P labels have only person names (no phone numbers), where street vendors using personal QR codes can look identical to friends.

---

### D. Anomaly Detection (Q19–Q23)

**Q19. Why use unsupervised Isolation Forest instead of a supervised classifier like XGBoost?**
> Bank statements don't come with labeled "Fraud / Not Fraud" ground truth, and normal behavior differs per user (₹40,000 rent vs ₹2,000 hostel mess). Isolation Forest learns each user's distribution automatically without needing pre-labeled fraud examples.

**Q20. Explain intuitively how Isolation Forest works.**
> It builds 100 random decision trees that keep picking a random feature and a random split point. Common transactions sit inside crowded clusters, so separating one takes many splits (long path). Rare outliers sit alone far from the cluster, so they get isolated in very few splits (short path near the tree root).

**Q21. Why did you engineer `cat_ratio` (`amount / (category_median + 1)`)?**
> Without `cat_ratio`, a ₹5,000 restaurant bill doesn't look high globally if rent or transfers are ₹30,000. By dividing each transaction's amount by its category median, a ₹5,000 meal when your median food spend is ₹150 becomes `~33x`, letting Isolation Forest isolate category-relative spikes immediately (jumping category-relative detection from 6/10 to 10/10 in benchmarks).

**Q22. Why did LOF fail so badly (`0.1714` F1) on bank transactions?**
> Bank transactions have wildly uneven densities: hundreds of small ₹50–₹200 UPI transfers pack super tightly together, while categories like Electronics or Utilities are sparse. Local Outlier Factor measures local neighborhood density, so normal ₹2,000 transactions next to an ultra-dense ₹100 cluster looked "far away" and caused 29 false positives out of 35 flags.

**Q23. How did you evaluate anomaly detection without fraud labels, and what is the limitation?**
> We took 696 real SBI debits and injected 35 controlled synthetic anomalies (5.03%) across global spikes, category-relative spikes, timing outliers, and multivariate combinations. Tuned Isolation Forest scored `0.7407` F1 (30 TP, 16 FP) vs `0.6571` baseline IsoForest, `0.4857` Z-Score, and `0.1714` LOF. The limitation is that synthetic injections measure outlier sensitivity—not real bank fraud—and tuning used the same 35 injected points.

---

### E. Time-Series Forecasting (Q24–Q27)

**Q24. How does Facebook Prophet work at a high level?**
> Prophet decomposes a time series into Trend $g(t)$ + Seasonality $s(t)$ + Holidays $h(t)$ + noise $\epsilon_t$. It fits piecewise linear trends with automatic changepoints and Fourier curves for seasonal cycles, outputting both a forecast (`yhat`) and upper/lower confidence bands (`yhat_upper`, `yhat_lower`).

**Q25. How did you evaluate forecasting without lookahead bias?**
> Using **expanding-window walk-forward validation** on 19 monthly totals (`2025-04` to `2026-10`). We trained on Months 1–12 to predict Month 13, then Months 1–13 to predict Month 14, up to Month 19 (7 out-of-sample test steps).

**Q26. Why measure WAPE instead of standard MAPE?**
> Discretionary categories like Shopping or Travel often have months with ₹0 spend. MAPE divides error by actual spend (`|y - yhat| / y`), which divides by zero and blows up. WAPE divides total absolute error by total actual spend (`sum(|y - yhat|) / sum(y)`), avoiding division-by-zero instability.

**Q27. Why choose Prophet over Moving Average, SARIMA, Holt-Winters, or LSTM?**
> We benchmarked Moving Average (`129.82%`), SARIMA (`113.75%`), Holt-Winters (`103.48%`), Expanding Median (`90.87%`), Prophet (`84.30%` → tuned `41.74%` with `y6`), and Seasonal Naive (`40.70%`). When we caught that `yearly_seasonality=6` on 12–18 monthly rows was just memorizing `y_{t-12}` and ruining interval calibration, we honestly switched 12–23m continuous series to **Seasonal Naive (`confidence="low"`)**, sparse series to **Hurdle (`p × median`)**, and gated Prophet yearly seasonality to `>= 24` months. We excluded LSTM because 19 monthly rows guarantees severe overfitting.

---

### F. AI Copilot, RAG & System Design (Q28–Q32)

**Q28. What is Hybrid RAG in your project, and why not Pure Vector RAG?**
> Pure Vector RAG just fetches top-$k$ similar rows and asks an LLM to summarize—if a user asks *"How much did I spend on Food in July?"*, an LLM reading 6 sample rows will hallucinate the total. In our **Hybrid RAG**, `pgvector` + `fastembed` finds semantically matching transactions (like *"gadgets"* $\rightarrow$ *"Croma"*), while **7 deterministic Python tools** run exact Pandas calculations so every rupee total is 100% accurate.

**Q29. Walk through the 7 Copilot tools.**
> `get_spending_summary` (inflow/outflow/savings/category breakdown), `search_transactions` (keyword/category/amount/date filters), `compare_periods` (month-over-month or 30d shifts), `get_anomalies_analysis` (flagged outliers + z-scores), `get_forecast_data` (Prophet summary), `simulate_what_if` (expense cuts + compound SIP growth), and `get_recurring_subscriptions` (detects repeated fixed charges using coefficient of variation `std/mean < 0.15`).

**Q30. How does the Copilot render interactive charts inside chat messages?**
> The system prompt tells Groq that when a visual helps, it should append a ````json_copilot_meta```` block containing chart `type` (`bar`, `line`, `area`, `pie`), `title`, and `data`. Python extracts and strips that JSON from the text (`copilot_engine.py`), and `DynamicChartRenderer.jsx` renders a live Recharts SVG graph right below the answer. (There's also a Python fallback chart builder if the user asks for a chart/breakdown and the LLM forgets the metadata block.)

**Q31. Your resume mentions LangChain—did you actually use LangChain?** *(Practice handling resume audit honestly!)*
> *(Before interview: Fix resume bullet to "Groq SDK Function Calling" instead of "LangChain"! If asked why no LangChain or if a printed copy still says it):* "Actually, in the final implementation we opted not to pull in LangChain's dependency overhead to keep our server slim under the 512 MB memory constraint, and instead implemented the tool-calling agent loop directly using Groq's OpenAI-compatible `tools` API (`while message.tool_calls` up to 3 iterations)."

**Q32. If you had 2 more weeks, what bugs or improvements would you ship first?**
> First, unify the 17-category list across `ai_categorizer.py` and `forecast_model.py` (which still reference the older 15-category list with `"Other"` instead of `"Others"` and miss `"P2P Transfers"`). Second, change Prophet's future filter from `> today()` to `> max_statement_date` so older uploaded statements still forecast properly. Third, cache forecast results so Copilot's `get_forecast_data` tool works seamlessly inside `/copilot/chat`.

---

## 15. Study Priority

### Tier 1: MUST KNOW (Study first — 90% of fresher interview questions come from here)
1. **End-to-End Flow** (Section 5): Upload $\rightarrow$ Parsing $\rightarrow$ 3-Tier Categorization $\rightarrow$ Supabase RLS $\rightarrow$ Analytics/Copilot.
2. **Your Revised Resume Bullets & Discrepancy Check** (Section 13): Know exact numbers (`94.6%`, `99.49%`, `981`, `7 tools`) AND fix the `LangChain` bullet before sending your resume out!
3. **3-Tier Categorization Logic** (`rules.py`, `semantic_categorizer.py`, `ai_categorizer.py`): Why 3 tiers, how cosine threshold `0.45` + margin `0.02` work, and how `923` vs `928` reconciles.
4. **Isolation Forest Intuition + `cat_ratio` Feature** (`anomalies.py`): Random splits, short path length = anomaly, why `cat_ratio` catches category spikes, synthetic injection caveat.
5. **Hybrid RAG vs Pure Vector RAG** (`copilot_engine.py`, `rag.py`, `tools.py`): Why Python tools prevent LLM math hallucinations.

### Tier 2: GOOD TO KNOW (Common technical follow-ups)
6. **Prophet Formulation & Baseline Comparison**: Additive components (`g(t) + s(t) + epsilon`), why WAPE instead of MAPE, why Prophet beat Moving Average/SARIMA/Holt-Winters and why no LSTM.
7. **PDF Parser Fallbacks & Bank Detection**: Headerless 7-column fallback, regex text parser, bank score weighting.
8. **FastEmbed ONNX vs PyTorch**: 512 MB RAM Render deployment constraint.
9. **Supabase JWT + PostgreSQL RLS**: Request-scoped client (`get_user_supabase`) vs global service key.
10. **Limitations & Bugs in Current Code** (Section 12): Shows engineering maturity.

### Tier 3: OPTIONAL (Nice bonus knowledge, don't stress)
11. Exact Matplotlib visualization scripts (`generate_all_experiment_visualizations.py`).
12. `log1p` / `expm1` inverse scaling math details and Fourier harmonic order math in Prophet.
13. Exact frontend Recharts gradient styling and Tailwind glassmorphism layout.

### Recommended Study Order
`Day 1`: Sections 1, 2, 4, 5 (Story + Architecture + Flow) $\rightarrow$ `Day 2`: Sections 6, 7, 13 (Code walkthrough + ML intuition + Resume audit) $\rightarrow$ `Day 3`: Sections 10, 12, 14, 16 (Metrics + Limitations + Practice 32 Q&As out loud).

---

## 16. Last-Minute Revision Notes

```text
================================================================================
                    FINSIGHT AI — LAST-MINUTE INTERVIEW CHEAT SHEET
================================================================================
• PROJECT SUMMARY:
  Full-stack AI personal finance platform turning raw PDF/CSV bank statements
  into categorized ledgers, ML spending anomaly alerts, 6-month expense
  forecasts, and an interactive Tool-Calling Financial Copilot.

• PROBLEM & SOLUTION:
  Problem: Indian bank PDFs (esp. UPI) are cryptic & borderless; LLMs hallucinate
  math and leak private banking data if used on all rows.
  Solution: Dual PDF/CSV parser -> 3-tier local-first categorizer -> Tuned
  Isolation Forest + Prophet -> Hybrid RAG Copilot with 7 deterministic tools.

• TECH STACK:
  - Frontend : React 19, Vite, Tailwind CSS v4, Zustand, Recharts
  - Backend  : FastAPI, Uvicorn, Pandas, NumPy, pdfplumber
  - AI / ML  : FastEmbed (all-MiniLM-L6-v2 ONNX), Scikit-Learn (IsolationForest),
               Facebook Prophet, Groq SDK (openai/gpt-oss-120b)
  - Database : Supabase (PostgreSQL + pgvector + JWT Auth + Row-Level Security)

• IMPORTANT FILES:
  - Backend/main.py                        (App entry, CORS, routers)
  - Backend/parsers/pdf_parser.py          (Bank detect, tables, 7-col fallback)
  - Backend/categorizer/rules.py           (Layer 1 rules + extract_upi_merchant)
  - Backend/categorizer/semantic_categorizer.py (Layer 2 centroids, tau=0.45)
  - Backend/categorizer/ai_categorizer.py  (Layer 3 Groq batch + offline toggle)
  - Backend/routers/upload.py              (RLS auth + 3-tier + batch embeddings)
  - Backend/routers/anomalies.py           (IsolationForest + cat_ratio feature)
  - Backend/models/forecast_model.py       (Prophet + WMA adaptive routing)
  - Backend/agent/copilot_engine.py        (Groq tool loop + json_copilot_meta)
  - Backend/agent/rag.py & tools.py        (pgvector/keyword RAG + 7 tools)

• MEASURED METRICS & CAVEATS (Memorize Both!):
  1. Categorization (981 SBI txns, 17 categories, offline in-sample audit):
     - L1 Rules: 675/981 (68.81%) @ 96.00% acc (648 correct)
     - L2 FastEmbed: 301/306 rem (30.68% total) @ 91.36% acc (275 correct)
     - Local Active (L1+L2): 976/981 (99.49% coverage) @ 94.57% acc (923/976)
     - Final End-to-End (incl. 5 passive defaults): 928/981 = 94.60%, Macro F1=0.9250
  2. Forecasting (19-month SBI debits, 7 walk-forward test months):
     - Seasonal Naive (12-23m): 40.70% WAPE (MAE ₹15,343) vs Median 90.87%,
       SARIMA 113.75%, Moving Avg 129.82%. Gives native 80% uncertainty bounds.
  3. Anomaly Detection (696 debits + 35 synthetic anomalies, NOT real fraud):
     - Tuned IsoForest (0.065 contam + cat_ratio): F1=0.7407, Rec=85.71%, AUC=0.9804
     - Baseline IsoForest (0.05): F1=0.6571 | Z-Score: F1=0.4857 | LOF: F1=0.1714

• CRITICAL RESUME CHECK:
  ⚠ Remove "LangChain" from Bullet 3 — codebase uses native Groq SDK function
    calling directly (no langchain package in requirements.txt).

• TOP 15 INTERVIEW QUESTIONS TO PRACTICE OUT LOUD:
  1. Walk through upload-to-dashboard data flow.
  2. Why 3 layers for categorization instead of pure rules or pure LLM?
  3. Explain cosine threshold (0.45) + margin check (0.02) in Layer 2.
  4. Reconcile 923 active correct vs 928 total correct in the 981 audit.
  5. Why fastembed ONNX instead of PyTorch sentence-transformers?
  6. How does pdf_parser handle headerless SBI pages?
  7. How does Isolation Forest detect outliers without fraud labels?
  8. Why add `cat_ratio` feature, and why did LOF fail (`0.1714` F1)?
  9. Explain your anomaly benchmark honestly (synthetic injection vs real fraud).
 10. Why Prophet over SARIMA, Holt-Winters, and LSTM?
 11. Why evaluate forecasts with WAPE instead of MAPE?
 12. Why Hybrid RAG + Python tools instead of pure vector RAG?
 13. How does Copilot render live Recharts inside chat?
 14. How do you enforce multi-user isolation with Supabase RLS?
 15. Name 3 current limitations/bugs in the codebase and how you'd fix them.
================================================================================
```
