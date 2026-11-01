import os
import json
import re
from typing import List, Dict, Any, Optional
from groq import Groq
from dotenv import load_dotenv

from .tools import (
    get_spending_summary,
    search_transactions,
    compare_periods,
    get_anomalies_analysis,
    get_forecast_data,
    simulate_what_if,
    get_recurring_subscriptions
)
from .rag import build_financial_context, retrieve_relevant_transactions

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
client = None

def get_groq_client():
    global client
    if client is not None:
        return client
    api_key = os.getenv("GROQ_API_KEY")
    if api_key:
        try:
            client = Groq(api_key=api_key)
            return client
        except Exception as e:
            print(f"[COPILOT] Failed to initialize Groq: {e}")
            return None
    return None

MODEL_NAME = "openai/gpt-oss-120b"

SYSTEM_INSTRUCTION = """
You are the AI Financial Copilot for "Bank Statement Analyzer", a state-of-the-art personal finance telemetry platform.
Your mission is to provide accurate, insightful, empathetic, and data-grounded financial intelligence to the user.

RULES & PRINCIPLES:
1. ALWAYS base your answers on the user's actual financial data provided in the context and retrieved via tools. Never hallucinate transaction numbers or balances.
2. Format all currency in Indian Rupees (₹) with proper comma separators (e.g. ₹24,500, ₹1,42,800.50).
3. When answering questions about spending, trends, anomalies, or future projections, USE YOUR TOOLS to calculate exact numbers.
4. For visual or trend requests (e.g. "show me a chart", "plot my dining spend", "compare categories"), formulate the chart structure so the user sees interactive Recharts.
5. Provide actionable takeaways, proactive suggestions, and root-cause explanations (e.g. "Your food expenses rose 22% mainly due to 8 Swiggy orders on weekends").
6. When responding to "What If" hypothetical questions, invoke `simulate_what_if` to project real numbers and explain the compound interest/runway benefits.
7. Keep responses concise, cleanly formatted in GitHub Markdown (bullet points, bold highlights, tables when appropriate).

STRUCTURED CHART & SUGGESTIONS CONVENTION:
At the very end of your response, if you generated a visualization or have smart follow-ups, include a JSON block in this exact markdown format:
```json_copilot_meta
{
  "chart": {
    "type": "bar" | "line" | "area" | "pie",
    "title": "Chart Title",
    "data": [
      {"name": "Food & Dining", "value": 14200},
      {"name": "Shopping", "value": 8500}
    ],
    "xKey": "name" | "month" | "date",
    "yKeys": [{"key": "value", "name": "Spent (₹)", "color": "#6366f1"}]
  },
  "suggested_actions": [
    "What if I reduce Food & Dining by 20%?",
    "Compare my spending with last month",
    "Show me all recurring subscriptions"
  ]
}
```
If no chart is needed for the query, omit the `"chart"` key in `json_copilot_meta` or set it to `null`.
"""

def execute_tool_call(tool_name: str, args: dict, user_data: dict) -> dict:
    """
    Routes and executes tool calls against the user's isolated in-memory financial dataset.
    """
    txs = user_data.get("transactions", [])
    anomalies = user_data.get("anomalies", [])
    forecast = user_data.get("forecast_data", {})

    if tool_name == "get_spending_summary":
        return get_spending_summary(
            transactions=txs,
            timeframe=args.get("timeframe", "all"),
            category=args.get("category"),
            tx_type=args.get("tx_type", "all")
        )

    elif tool_name == "search_transactions":
        return search_transactions(
            transactions=txs,
            query=args.get("query"),
            category=args.get("category"),
            min_amount=args.get("min_amount"),
            max_amount=args.get("max_amount"),
            start_date=args.get("start_date"),
            end_date=args.get("end_date"),
            tx_type=args.get("tx_type"),
            limit=args.get("limit", 15)
        )

    elif tool_name == "compare_periods":
        return compare_periods(
            transactions=txs,
            period_type=args.get("period_type", "month_over_month"),
            category=args.get("category")
        )

    elif tool_name == "get_anomalies_analysis":
        return get_anomalies_analysis(
            transactions=txs,
            anomalies_data=anomalies
        )

    elif tool_name == "get_forecast_data":
        return get_forecast_data(
            forecast_data=forecast,
            category=args.get("category")
        )

    elif tool_name == "simulate_what_if":
        adjustments = args.get("adjustments", {})
        if isinstance(adjustments, str):
            try:
                adjustments = json.loads(adjustments)
            except:
                adjustments = {}
        return simulate_what_if(
            transactions=txs,
            forecast_data=forecast,
            adjustments=adjustments,
            monthly_investment=float(args.get("monthly_investment", 0.0)),
            expected_annual_return_pct=float(args.get("expected_annual_return_pct", 8.0)),
            projection_months=int(args.get("projection_months", 6))
        )

    elif tool_name == "get_recurring_subscriptions":
        return get_recurring_subscriptions(transactions=txs)

    return {"error": f"Tool '{tool_name}' not recognized."}


# Tool Declarations for Groq/OpenAI Function Calling
AGENT_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "get_spending_summary",
            "description": "Calculates total inflow, outflow, net savings, average daily burn, and categorical spend distribution for a given timeframe (30d, 90d, 180d, year, all) and optional category.",
            "parameters": {
                "type": "object",
                "properties": {
                    "timeframe": {"type": "string", "description": "Time window: '30d', '90d', '180d', 'year', or 'all'"},
                    "category": {"type": "string", "description": "Optional category filter like 'Food & Dining', 'Shopping', etc."},
                    "tx_type": {"type": "string", "description": "'debit', 'credit', or 'all'"}
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "search_transactions",
            "description": "Searches and filters specific individual transactions by keyword, merchant name, category, date range, or amount range.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Search keyword (merchant, note, description)"},
                    "category": {"type": "string", "description": "Specific category name"},
                    "min_amount": {"type": "number", "description": "Minimum transaction amount in INR"},
                    "max_amount": {"type": "number", "description": "Maximum transaction amount in INR"},
                    "start_date": {"type": "string", "description": "Start date YYYY-MM-DD"},
                    "end_date": {"type": "string", "description": "End date YYYY-MM-DD"},
                    "limit": {"type": "integer", "description": "Max results to return (default 15)"}
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "compare_periods",
            "description": "Compares spending between two time periods (e.g. Current Month vs Previous Month or Last 30d vs Prior 30d) and highlights the biggest categorical drivers of increase/decrease.",
            "parameters": {
                "type": "object",
                "properties": {
                    "period_type": {"type": "string", "description": "'month_over_month' or '30d'"},
                    "category": {"type": "string", "description": "Optional category filter"}
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_anomalies_analysis",
            "description": "Retrieves transactions flagged as outliers/anomalies by the Isolation Forest model along with statistical deviations (z-scores, variance from category mean).",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_forecast_data",
            "description": "Retrieves future monthly expense projections and confidence intervals modeled by Facebook Prophet / Weighted Moving Average.",
            "parameters": {
                "type": "object",
                "properties": {
                    "category": {"type": "string", "description": "Optional specific category to inspect"}
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "simulate_what_if",
            "description": "Simulates hypothetical changes in spending (e.g. reduce Food & Dining by 20%, Shopping by 15%) and projects monthly cash savings, compound investment growth, and future trajectory.",
            "parameters": {
                "type": "object",
                "properties": {
                    "adjustments": {
                        "type": "object", 
                        "description": "Category reduction decimals, e.g. {'Food & Dining': -0.20, 'Shopping': -0.15}"
                    },
                    "monthly_investment": {"type": "number", "description": "Additional monthly SIP / investment amount in INR"},
                    "expected_annual_return_pct": {"type": "number", "description": "Expected annual ROI percentage (default 8.0)"},
                    "projection_months": {"type": "integer", "description": "Months to project forward (default 6)"}
                },
                "required": ["adjustments"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_recurring_subscriptions",
            "description": "Scans statement transactions to detect fixed repeating charges (e.g. Netflix, Spotify, gym, rent, utility bills, SIPs).",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    }
]

def run_copilot_turn(
    user_message: str,
    conversation_history: List[Dict[str, str]],
    user_data: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Executes an agentic conversation turn with tool calling, context retrieval,
    and structured output synthesis.
    """
    client = get_groq_client()
    if not client:
        return {
            "response": "Groq API Key is missing. Please set `GROQ_API_KEY` in your Render Environment Variables.",
            "tool_calls": [],
            "chart": None,
            "suggested_actions": []
        }

    transactions = user_data.get("transactions", [])
    anomalies = user_data.get("anomalies", [])
    forecast_data = user_data.get("forecast_data", {})
    user_id = user_data.get("user_id")
    supabase_client = user_data.get("supabase")

    # Build RAG Context (Deterministic Telemetry + Hybrid pgvector / Keyword Retrieval)
    rag_context = build_financial_context(transactions, anomalies, forecast_data)
    relevant_txs = retrieve_relevant_transactions(
        transactions, 
        user_message, 
        top_k=6, 
        user_id=user_id, 
        supabase_client=supabase_client
    )

    relevant_txs_str = ""
    if relevant_txs:
        relevant_txs_str = "\nRelevant Sample Transactions:\n" + "\n".join([
            f"- {t.get('date')}: {t.get('description')} (₹{t.get('amount')}, {t.get('type')}, {t.get('category')})"
            for t in relevant_txs
        ])

    # Convert conversation history to Groq/OpenAI messages format
    full_system_context = f"{SYSTEM_INSTRUCTION}\n\n{rag_context}\n{relevant_txs_str}"
    
    messages = [{"role": "system", "content": full_system_context}]
    
    for msg in conversation_history[-6:]:
        role = "user" if msg.get("role") == "user" else "assistant"
        messages.append({
            "role": role,
            "content": msg.get("content", "")
        })

    # Add current user prompt
    messages.append({"role": "user", "content": user_message})

    executed_tool_traces = []

    try:
        # Step 1: Initial call with function calling enabled
        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=messages,
            tools=AGENT_TOOLS,
            tool_choice="auto",
            temperature=0.3
        )

        max_tool_iterations = 3
        curr_iter = 0
        message = response.choices[0].message

        while message.tool_calls and curr_iter < max_tool_iterations:
            curr_iter += 1
            
            # Append assistant's function call message
            messages.append(message.model_dump(exclude_unset=True))

            for fc in message.tool_calls:
                fn_name = fc.function.name
                try:
                    fn_args = json.loads(fc.function.arguments)
                except:
                    fn_args = {}
                
                # Execute tool
                tool_result = execute_tool_call(fn_name, fn_args, user_data)
                
                # Record trace for UI
                executed_tool_traces.append({
                    "name": fn_name,
                    "args": fn_args,
                    "result_summary": str(tool_result)[:180] + "..." if len(str(tool_result)) > 180 else str(tool_result)
                })

                # Append function response message
                messages.append({
                    "role": "tool",
                    "tool_call_id": fc.id,
                    "name": fn_name,
                    "content": json.dumps(tool_result)
                })

            # Call Groq with the tool outputs
            response = client.chat.completions.create(
                model=MODEL_NAME,
                messages=messages,
                tools=AGENT_TOOLS,
                tool_choice="auto",
                temperature=0.3
            )
            message = response.choices[0].message

        raw_text = message.content or "I have processed your financial data."

        # Parse copilot metadata (chart + suggested actions)
        chart_data = None
        suggested_actions = [
            "What if I reduce Food & Dining by 20%?",
            "Compare this month with last month",
            "Detect recurring subscriptions"
        ]

        meta_match = re.search(r"```json_copilot_meta\s*([\s\S]*?)\s*```", raw_text)
        if meta_match:
            try:
                meta_json = json.loads(meta_match.group(1).strip())
                chart_data = meta_json.get("chart")
                if meta_json.get("suggested_actions"):
                    suggested_actions = meta_json.get("suggested_actions")
            except Exception as e:
                print(f"Meta JSON parsing warning: {e}")
            
            # Clean meta block from user-visible response text
            clean_text = re.sub(r"```json_copilot_meta\s*[\s\S]*?\s*```", "", raw_text).strip()
        else:
            clean_text = raw_text.strip()

        # Fallback auto-chart generation if the user asked for a chart or category breakdown and no chart was emitted
        if not chart_data and ("chart" in user_message.lower() or "breakdown" in user_message.lower() or "compare" in user_message.lower() or "visual" in user_message.lower()):
            # Build an automatic category bar chart
            cat_summary = get_spending_summary(transactions, timeframe="all")
            cat_breakdown = cat_summary.get("category_breakdown", {})
            if cat_breakdown:
                chart_items = [
                    {"name": cat, "amount": info["total"]}
                    for cat, info in list(cat_breakdown.items())[:6]
                ]
                chart_data = {
                    "type": "bar",
                    "title": "Category Spending Distribution",
                    "data": chart_items,
                    "xKey": "name",
                    "yKeys": [{"key": "amount", "name": "Spent (₹)", "color": "#6366f1"}]
                }

        return {
            "response": clean_text,
            "tool_calls": executed_tool_traces,
            "chart": chart_data,
            "suggested_actions": suggested_actions[:4]
        }

    except Exception as e:
        print(f"❌ Groq Copilot Error: {e}")
        # Fallback response using pure deterministic tools
        summary = get_spending_summary(transactions, timeframe="30d")
        return {
            "response": f"I analyzed your statement data. In the last 30 days, your total outflow was ₹{summary.get('total_spent', 0):,.2f} across {summary.get('transaction_count', 0)} transactions. (Note: AI generation hit an error: {str(e)[:100]})",
            "tool_calls": executed_tool_traces,
            "chart": None,
            "suggested_actions": [
                "What if I reduce Food & Dining by 20%?",
                "Show spending comparison for last month"
            ]
        }
