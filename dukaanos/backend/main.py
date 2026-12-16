import os, json
from datetime import datetime, timedelta, timezone
from uuid import UUID
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from openai import OpenAI
from supabase import create_client
import edge_tts

load_dotenv()
db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_KEY"])
ai = OpenAI(api_key=os.environ["GROQ_API_KEY"], base_url="https://api.groq.com/openai/v1")
PKT = timezone(timedelta(hours=5))
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"], allow_methods=["*"], allow_headers=["*"])

def snapshot():
    products = db.table("products").select("*").eq("active", True).order("id").execute().data
    customers = db.table("customers").select("*").order("name").execute().data
    suppliers = db.table("suppliers").select("*").order("name").execute().data
    now = datetime.now(PKT)
    today = now.date()
    since = datetime.combine(today - timedelta(days=29), datetime.min.time(), PKT)
    log = db.table("log").select("*").gte("at", since.isoformat()).order("at", desc=True).limit(1000).execute().data
    when = lambda r: datetime.fromisoformat(r["at"]).astimezone(PKT)
    sales = [r for r in log if r["type"] in ("sale", "credit")]
    week = [r for r in sales if (today - when(r).date()).days < 7]
    days = max([(today - when(r).date()).days + 1 for r in week], default=1)
    lead = {x["id"]: x["delivery_days"] for x in suppliers}
    alerts = []
    for p in products:
        avg = sum(r["qty"] for r in week if r["product_id"] == p["id"]) / days
        left = p["stock"] / avg if avg else None
        wait = lead.get(p["supplier_id"], 2)
        p["days_left"] = round(left, 1) if avg else None
        p["stockout"] = (today + timedelta(days=int(left))).isoformat() if avg else None
        p["low"] = p["stock"] <= p["min_stock"] or (avg > 0 and left <= wait)
        p["reorder"] = max(0, round(avg * (7 + wait) + p["min_stock"] - p["stock"])) if p["low"] else 0
        past = [r["qty"] for r in sales if r["product_id"] == p["id"]]
        for r in sales:
            if r["product_id"] == p["id"] and len(past) >= 4 and when(r).date() == today:
                usual = (sum(past) - r["qty"]) / (len(past) - 1)
                if r["qty"] > 3 * usual: alerts.append(f"Unusually large sale: {r['qty']} x {p['name']}")
    for x, y in zip(log, log[1:]):
        same = all(x[k] == y[k] for k in ("type", "label", "total"))
        if same and when(x).date() == today and x["type"] != "adjust" and (when(x) - when(y)).total_seconds() < 120:
            alerts.append(f"Possible duplicate entry: {x['label']} Rs {x['total']}")
    mine = [r for r in log if when(r).date() == today]
    s = sum(r["total"] for r in mine if r["type"] in ("sale", "credit"))
    g = s - sum(r["cost"] for r in mine if r["type"] in ("sale", "credit"))
    e = sum(r["total"] for r in mine if r["type"] == "expense")
    return {"products": products, "customers": customers, "suppliers": suppliers, "log": log, "alerts": alerts,
            "today": {"sales": s, "profit": g, "expenses": e, "net": g - e}}

PROMPT = """You are the careful brain of a Pakistani shop. Input is Urdu, Roman Urdu or English, often from imperfect speech recognition. Never use Hindi or Devanagari.
Return JSON: {"said_ur":"the message in Urdu script","said_roman":"the message in Roman Urdu","items":[{"type":"sale|purchase|expense|credit|loan|payment|add_product|remove_product|remove_stock","cartons":int|null,"carton_price":number|null,"pack_size":int|null,"supplier":string|null,"product_id":int|null,"new_name":string|null,"qty":int|null,"price":number|null,"amount":number|null,"customer":string|null,"note":string}],"reply":"short Urdu script","ask":true if you are asking the shopkeeper a question}
Rules:
- said_ur and said_roman are ONLY the latest user message, nothing else.
- Cash lent to a named person ("Ali ko 1500 udhaar diye") is loan with amount. Goods on udhaar is credit.
- sale: becha, di, bik gaya. purchase: kharida, maal aya, stock add karo. credit: GOODS on udhaar. loan: CASH udhaar. payment: customer returns money. expense: kharcha, bill, kiraya.
- ek=1 do=2 teen=3 char=4 paanch=5 das=10 darjan=12 adha darjan=6 sau=100 hazar=1000 derh sau=150 dhai sau=250.
- price is PER UNIT, null if not said. "100 rupay ke 5" means price 20.
- Match products by name, name_ur or aliases, allowing misheard spellings. Never pick a different size or brand. If two fit, ask which.
- A clearly named item not in DATA: product_id null, new_name in English letters.
- One item per product. Never invent a quantity or name. Fractions of a unit, or anything unclear: no items, ask one question.
- Carton/cotton/peti: set cartons, carton_price (price of ONE carton, null if unsaid) and qty null. pack_size only if the shopkeeper says it; if neither said nor in DATA, ask. A purchase without any price: ask it.
- Goods given to a named person with cash or udhaar not said: ask which.
- add_product: new item with price and qty. remove_product: delete an item from the list. remove_stock: damaged, expired or thrown away.
- supplier: who the goods were bought from.
- The context may hold an unsaved entry; apply the correction and return the full items.
- Customer names in Roman letters, reusing DATA spelling.
- Business questions: no items. Answer in up to 4 sentences using only DATA and FACTS; suggest one action. Say so if history is too short. Price what-if assumes demand stays the same."""

def facts(d):
    now = datetime.now(PKT)
    log = db.table("log").select("*").gte("at", (now - timedelta(days=60)).isoformat()).limit(2000).execute().data
    out = {}
    for name, lo, hi in (("last_30_days", 0, 30), ("previous_30_days", 30, 60), ("last_7_days", 0, 7), ("previous_7_days", 7, 14)):
        rows = [r for r in log if lo <= (now - datetime.fromisoformat(r["at"])).days < hi]
        sales = [r for r in rows if r["type"] in ("sale", "credit")]
        total = sum(r["total"] for r in sales)
        exp = sum(r["total"] for r in rows if r["type"] == "expense")
        qty = {}
        for r in sales: qty[r["label"]] = qty.get(r["label"], 0) + r["qty"]
        out[name] = {"sales": total, "expenses": exp, "net_profit": total - sum(r["cost"] for r in sales) - exp, "qty_sold": qty}
    owe = sorted(d["customers"], key=lambda c: -c["balance"])
    out["top_udhaar"] = owe[:3]
    out["reorder"] = {p["name"]: p["reorder"] for p in d["products"] if p["reorder"]}
    return out

class Msg(BaseModel):
    text: str = Field(max_length=1000)
    context: str = Field("", max_length=2000)

@app.get("/data")
def data():
    try:
        return snapshot()
    except Exception as e:
        import traceback
        error = traceback.format_exc()
        print(error, flush=True)
        raise HTTPException(
            status_code=500,
            detail=f"{type(e).__name__}: {str(e)}"
        )
    
@app.get("/debug-db")
def debug_db():
    results = {}

    tests = {
        "products": lambda: db.table("products").select("*").order("id").execute().data,
        "customers": lambda: db.table("customers").select("*").gt("balance", 0).execute().data,
        "log": lambda: db.table("log").select("*").limit(5).execute().data
    }

    for name, test in tests.items():
        try:
            rows = test()
            results[name] = {
                "status": "SUCCESS",
                "row_count": len(rows),
                "columns": list(rows[0].keys()) if rows else []
            }
        except Exception as e:
            results[name] = {
                "status": "FAILED",
                "error": str(e)
            }

    return results


@app.post("/transcribe")
def transcribe(file: UploadFile):
    r = ai.audio.transcriptions.create(model="whisper-large-v3", file=(file.filename, file.file.read()), language="ur", temperature=0,
        prompt="دکان کی گفتگو: " + "، ".join(p.get("name_ur") or p["name"] for p in db.table("products").select("*").eq("active", True).limit(40).execute().data)[:600])
    return {"text": r.text}

@app.post("/parse")
def parse(m: Msg):
    d = snapshot()
    keys = ("id", "name", "name_ur", "aliases", "stock", "price", "cost", "pack_size")
    data = {"columns": keys, "products": [[p.get(k) for k in keys] for p in d["products"]], "customers": d["customers"], "today": d["today"]}
    r = ai.chat.completions.create(model="openai/gpt-oss-120b", temperature=0, response_format={"type": "json_object"}, messages=[
        {"role": "system", "content": PROMPT + "\nDATA: " + json.dumps(data, ensure_ascii=False) + "\nFACTS: " + json.dumps(facts(d), ensure_ascii=False) + "\nEARLIER CHAT AND UNSAVED ENTRY (background only, never copy it): " + m.context},
        {"role": "user", "content": m.text}])
    out = json.loads(r.choices[0].message.content)
    for k in ("said_ur", "said_roman"):
        if len(out.get(k) or "") > len(m.text) * 3 + 40: out[k] = None
    ids = {p["id"] for p in d["products"]}
    for i in out.get("items") or []:
        if i.get("product_id") not in ids: i["product_id"] = None
        if i.get("cartons"):
            p = next((p for p in d["products"] if p["id"] == i["product_id"]), {})
            size = i.get("pack_size") or p.get("pack_size")
            if not size:
                return {**out, "items": [], "ask": True, "reply": "ایک کارٹن میں کتنے پیس ہیں؟"}
            i["pack_size"], i["qty"] = size, int(i["cartons"] * size)
            if i.get("carton_price"): i["price"] = round(i["carton_price"] / size, 2)
    return out

class Tx(BaseModel):
    request_id: UUID
    items: list[dict]

@app.post("/confirm")
def confirm(tx: Tx):
    made, rest, later = [], [], []
    try:
        for i in tx.items:
            kind, pid, name = i.get("type"), i.get("product_id"), (i.get("new_name") or "").strip()
            price, qty = float(i.get("price") or 0), int(i.get("qty") or 0)
            if kind == "remove_product":
                if not pid: raise ValueError("Product not found")
                later.append((pid, {"active": False}, None))
            elif kind == "remove_stock":
                p = db.table("products").select("*").eq("id", pid).execute().data
                if not p or not 0 < qty <= p[0]["stock"]: raise ValueError("Check the quantity to remove")
                later.append((pid, {"stock": p[0]["stock"] - qty}, {"type": "adjust", "product_id": pid, "label": p[0]["name"], "qty": -qty, "total": 0}))
            else:
                if not pid and name and kind in ("sale", "purchase", "credit", "add_product"):
                    if price <= 0 or qty <= 0: raise ValueError("Enter quantity and price for the new item")
                    buy = kind == "purchase"
                    row = db.table("products").insert({"name": name, "stock": 0 if buy else qty, "pack_size": i.get("pack_size"),
                        "cost": price if buy else round(price * 0.9), "price": round(price * 1.1) if buy else price}).execute().data[0]
                    made.append(row["id"])
                    i["product_id"] = pid = row["id"]
                elif kind == "add_product": raise ValueError("This product already exists. Say that stock arrived instead.")
                if kind != "add_product": rest.append(i)
        if rest: db.rpc("confirm_tx", {"req": str(tx.request_id), "items": rest}).execute()
    except Exception as ex:
        for pid in made: db.table("products").delete().eq("id", pid).execute()
        raise HTTPException(400, getattr(ex, "message", str(ex)))
    for pid, change, entry in later:
        db.table("products").update(change).eq("id", pid).execute()
        if entry: db.table("log").insert(entry).execute()
    for i in rest:
        who = (i.get("supplier") or "").strip()
        if i.get("type") != "purchase" or not who: continue
        found = db.table("suppliers").select("id").ilike("name", who).execute().data or db.table("suppliers").insert({"name": who}).execute().data
        change = {"supplier_id": found[0]["id"]}
        if i.get("pack_size"): change["pack_size"] = i["pack_size"]
        db.table("products").update(change).eq("id", i["product_id"]).execute()
    return snapshot()

class Product(BaseModel):
    name: str = Field(min_length=1)
    stock: int = Field(ge=0)
    cost: float = Field(ge=0)
    price: float = Field(ge=0)
    min_stock: int = Field(5, ge=0)
    barcode: str | None = None
    supplier_id: int | None = None

@app.post("/products")
def add(p: Product):
    db.table("products").insert(p.model_dump()).execute()
    return snapshot()

@app.put("/products/{pid}")
def edit(pid: int, p: Product):
    old = db.table("products").select("stock").eq("id", pid).execute().data
    if not old: raise HTTPException(404, "Product not found")
    db.table("products").update(p.model_dump()).eq("id", pid).execute()
    diff = p.stock - old[0]["stock"]
    if diff: db.table("log").insert({"type": "adjust", "product_id": pid, "label": p.name, "qty": diff, "total": 0}).execute()
    return snapshot()

@app.delete("/products/{pid}")
def remove(pid: int):
    db.table("products").update({"active": False}).eq("id", pid).execute()
    return snapshot()

class Supplier(BaseModel):
    name: str = Field(min_length=1)
    phone: str = ""
    delivery_days: int = Field(2, ge=0)

@app.post("/suppliers")
def supplier(x: Supplier):
    db.table("suppliers").insert(x.model_dump()).execute()
    return snapshot()

@app.get("/summary")
def summary():
    d = snapshot()
    d["log"] = d["log"][:100]
    r = ai.chat.completions.create(model="openai/gpt-oss-120b", messages=[
        {"role": "system", "content": "Write a short daily shop summary in Urdu script (never Hindi): today's sales, net profit, best seller, pending udhaar and 2 actions for tomorrow. Use only the data. Plain text."},
        {"role": "user", "content": json.dumps(d, ensure_ascii=False)}])
    return {"text": r.choices[0].message.content}

@app.get("/speak")
async def speak(text: str):
    async def audio():
        async for c in edge_tts.Communicate(text[:500], "ur-PK-AsadNeural").stream():
            if c["type"] == "audio": yield c["data"]
    return StreamingResponse(audio(), media_type="audio/mpeg")
