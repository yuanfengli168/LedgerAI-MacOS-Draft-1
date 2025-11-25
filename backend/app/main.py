from fastapi import FastAPI, UploadFile, File, Form, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from typing import List
from decimal import Decimal, InvalidOperation
import json
import os
import requests

from app.converter import process_form_data

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:3b-instruct")

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/convert")
async def convert(
    files: List[UploadFile] = File(None),
    texts: List[str] = Form(None)
):
    result_json = await process_form_data(files, texts)
    return JSONResponse(content=result_json)

# --- Deterministic totals aggregation ---

def to_decimal(value):
    if value is None or value == "":
        return Decimal("0")
    try:
        if isinstance(value, str):
            value = value.replace(",", "").strip()
        return Decimal(str(value))
    except (InvalidOperation, ValueError):
        return Decimal("0")

def get_rate_to_sgd(code: str) -> Decimal:
    code = (code or "").strip().lower()
    if code == "usd":
        return Decimal("1.35")
    if code in ("rmb", "cny"):
        return Decimal("0.19")
    return Decimal("1.0")

def aggregate_reviewed_data(reviewed: dict):
    excels = reviewed.get("excels") or []
    manual = reviewed.get("manual_entries") or []

    details = {"files": [], "manual_entries": []}
    grand_spend_sgd = Decimal("0")
    grand_income_sgd = Decimal("0")

    # Files: expect headers include 'Spending'/'Income'; missing is treated zero.
    for f in excels:
        title = f.get("description") or "file"
        headers = f.get("headers") or []
        rows = f.get("rows") or []
        cur = "sgd"
        if isinstance(title, str) and "Currency:" in title:
            try:
                cur = title.split("Currency:")[-1].strip().split(",")[0].strip().lower()
            except Exception:
                cur = "sgd"
        rate = get_rate_to_sgd(cur)

        spend = Decimal("0"); inc = Decimal("0")
        for r in rows:
            if r.get("_deleted"):
                continue
            if "Spending" in headers:
                spend += to_decimal(r.get("Spending"))
            if "Income" in headers:
                inc += to_decimal(r.get("Income"))
        spend_sgd = spend * rate
        inc_sgd = inc * rate
        grand_spend_sgd += spend_sgd
        grand_income_sgd += inc_sgd
        details["files"].append({
            "title": title,
            "currency": cur,
            "spending": str(spend),
            "income": str(inc),
            "spending_sgd": str(spend_sgd),
            "income_sgd": str(inc_sgd)
        })

    for m in manual:
        desc = m.get("description") or "manual"
        spend = to_decimal(m.get("spending"))
        inc = to_decimal(m.get("income"))
        cur_sp = (m.get("spending_currency") or "sgd").lower()
        cur_in = (m.get("income_currency") or "sgd").lower()
        spend_sgd = spend * get_rate_to_sgd(cur_sp)
        inc_sgd = inc * get_rate_to_sgd(cur_in)
        grand_spend_sgd += spend_sgd
        grand_income_sgd += inc_sgd
        details["manual_entries"].append({
            "description": desc,
            "spending": str(spend),
            "spending_currency": cur_sp,
            "income": str(inc),
            "income_currency": cur_in,
            "spending_sgd": str(spend_sgd),
            "income_sgd": str(inc_sgd)
        })

    result = {
        "details": details,
        "totals": {
            "spending_sgd": str(grand_spend_sgd),
            "income_sgd": str(grand_income_sgd)
        },
        "date_range": reviewed.get("date_range")
    }
    return result

# --- Ollama streaming proxy ---

def build_explanation_prompt(agg_result: dict, user_query: str | None = None) -> str:
    base = (
        "You are a financial explanation assistant. The numbers below are already calculated and correct. "
        "Explain clearly in plain English, highlight key insights, and ask one brief clarifying question if helpful.\n\n"
    )
    payload = json.dumps(agg_result, ensure_ascii=False)
    if user_query and isinstance(user_query, str):
        return base + f"User question: {user_query}\n\nReviewed totals JSON:\n{payload}\n\nRespond without markdown tables."
    return base + f"Reviewed totals JSON:\n{payload}\n\nRespond without markdown tables."

def ollama_stream(prompt: str, model: str | None = None):
    m = model or OLLAMA_MODEL
    url = f"{OLLAMA_BASE_URL}/api/chat"
    payload = {
        "model": m,
        "messages": [
            {"role": "system", "content": "You are a helpful financial explanation assistant. Calculations are already done. Do not recompute numbers; just explain and summarize clearly."},
            {"role": "user", "content": prompt}
        ],
        "stream": True,
        "options": {"temperature": 0.2}
    }
    with requests.post(url, json=payload, stream=True) as r:
        r.raise_for_status()
        for raw in r.iter_lines():
            if not raw:
                continue
            try:
                obj = json.loads(raw.decode("utf-8"))
            except Exception:
                line = raw.decode("utf-8")
                if line.startswith("data: "):
                    try:
                        obj = json.loads(line[6:])
                    except Exception:
                        continue
                else:
                    continue
            msg = obj.get("message", {})
            content = msg.get("content")
            if content:
                yield content
            if obj.get("done"):
                break

@app.post("/api/llm")
async def llm_explain(request: Request):
    payload = await request.json()
    print("/api/llm received:", payload)
    user_text = None
    reviewed = None
    if isinstance(payload, dict):
        if "user_message" in payload and isinstance(payload["user_message"], str):
            user_text = payload["user_message"]
        else:
            reviewed = payload
    agg = None
    if reviewed:
        try:
            agg = aggregate_reviewed_data(reviewed)
        except Exception as e:
            agg = {"error": f"failed to aggregate: {e}", "raw": reviewed}
    else:
        agg = {"details": {}, "totals": {}, "note": "No structured totals provided."}

    def generator():
        prompt = build_explanation_prompt(agg, user_text)
        for chunk in ollama_stream(prompt):
            yield chunk

    return StreamingResponse(generator(), media_type="text/event-stream", headers={"Access-Control-Allow-Origin": "*"})
