<p align="center">
  <img src="./docs/banner.png" alt="DukaanOS banner" width="100%">
</p> 

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white">
  <img alt="Groq" src="https://img.shields.io/badge/Groq-Whisper_+_LLM-F55036">
  <img alt="Status" src="https://img.shields.io/badge/status-hackathon_prototype-orange">
</p>

# 🏪 DukaanOS — AI-Powered Business Management & Predictive Inventory

> **Your AI Employee. Your Business Under Control.**

*Built for a university hackathon.* DukaanOS lets a shopkeeper run the whole shop by **talking**. Instead of typing every sale into a form, the shopkeeper says:

> *"Aaj 10 Milkpak ke dabbay bikay"* · *"Ali ne 500 udhaar liya"* · *"Ali ne 100 wapis diye"* · *"Aaj kitna kamaya?"*

**No typing, reading or accounting knowledge needed: just speak.** The AI understands Urdu, Roman Urdu and English, turns the sentence into a structured record, **asks the shopkeeper to confirm**, and only then updates stock, sales, expenses and customer credit (udhaar). It also warns when products are about to run out and explains the day in a spoken Urdu summary.

---

## 📑 Table of contents

1. [The problem we solve](#-the-problem-we-solve)
2. [Why DukaanOS stands out](#-why-dukaanos-stands-out)
3. [Features](#-features)
4. [How it works](#-how-it-works)
5. [Tech stack](#-tech-stack)
6. [Project structure](#-project-structure)
7. [Database design](#-database-design)
8. [API reference](#-api-reference)
9. [Getting started](#-getting-started)
10. [Demo script](#-demo-script)
11. [Future improvements](#-future-improvements)
12. [Team](#-team)

---

## 🎯 The problem we solve

Pakistan has a huge number of small dukaans: kiryana stores, general stores, dairy and wholesale shops. Most of them are run by hardworking owners who **cannot keep proper records**.

- 📒 **Records live in notebooks or in memory.** Sales, purchases and expenses are written late, written wrongly, or never written.
- 🔤 **Many shopkeepers have limited literacy.** Writing, reading, typing English, and using forms or spreadsheets is hard for them. Existing business apps assume you can do all of it.
- 💸 **Nobody knows the real profit.** Without records, the owner cannot say how much was earned today, this week or this month.
- 🧾 **Udhaar is forgotten or argued over.** Who owes what, and how much has already been paid back, is kept in memory.
- 📉 **Stock runs out without warning**, and lost customers never come back. Or money is stuck in goods that don't sell.
- 💰 **Business intelligence is for big companies.** Small shops cannot afford software or an accountant.

**Our idea:** if talking is all a shopkeeper needs to do, then literacy stops being a barrier. DukaanOS is an AI employee who listens in Urdu and does the record-keeping.

### Just say it, DukaanOS does the rest

| The shopkeeper says | DukaanOS does |
|---|---|
| *"Aaj 10 Milkpak ke dabbay bikay"* | Records the sale, reduces stock, adds to today's income |
| *"Ali ne 500 udhaar liya"* | Adds Rs 500 to Ali's udhaar |
| *"Ali ne 100 wapis diye"* | Reduces Ali's udhaar to Rs 400 |
| *"Bijli ka bill 3000"* | Records the expense and updates profit |
| *"100 biscuit maal aaya"* | Adds stock and updates the cost price |
| *"Aaj kitna kamaya?"* | Answers aloud in Urdu with today's profit |
| *"Kya khatam hone wala hai?"* | Tells which products will run out soon and what to order |

Every entry is read back and needs one tap on **Confirm**, so mistakes don't get saved. Even a shopkeeper who cannot read can use the app: speak, listen to the Urdu reply, tap the big green button.

---

## 🌟 Why DukaanOS stands out

| | |
|---|---|
| 🗣️ **Speaks the shopkeeper's language** | Urdu, Roman Urdu and English, in and out, with a native Pakistani Urdu voice |
| 🤝 **AI proposes, the human approves** | Every entry is checked on a confirm card before the database changes |
| 🛡️ **Reliable records** | Each save is one database transaction with duplicate protection and stock checks |
| 🔮 **Looks ahead** | Predicts stockout dates and suggests what to reorder and how much it will cost |
| 💬 **A business analyst you can talk to** | Ask "Aaj kitna kamaya?" and get a spoken answer from real data |
| 🧾 **Built for udhaar** | Cash and goods credit, part payments and a clear balance for each customer |

---

## ✨ Features

Everything below can be done by just speaking, in the shopkeeper's own language.

### 🎙️ Voice assistant
| Feature | Details |
|---|---|
| Speech to text | Whisper (`whisper-large-v3` on Groq), tuned for Urdu |
| Languages | Urdu, Roman Urdu, English and mixed sentences |
| Understanding | An LLM extracts product, quantity, price, customer and transaction type |
| Spoken replies | Male Pakistani Urdu voice (`ur-PK-AsadNeural`) |
| Clarifying questions | If "2 milk" could mean two products, the AI asks which one instead of guessing |
| Business questions | "Aaj kitna kamaya?", "Kitna udhaar baqi hai?" are answered from real data |
| Text input | Typing works as an alternative to voice |

### ✅ Safe approval workflow
The AI **proposes**, the shopkeeper **approves**. Nothing is saved until **Confirm** is pressed.

- Shows what was heard, the products, quantities, prices, totals and **stock before → after**
- Quantity and price can be edited before saving
- Duplicate submissions are blocked (every confirmation carries a unique request ID)
- Saving happens in **one database transaction**: all changes are saved, or none are
- Selling more than the available stock is rejected

### 📦 Inventory (Excel-style table)
- Editable cells: change a value, then click ✓ to save
- Add, edit and delete products (deleted products are hidden but keep their history)
- Minimum stock level per product, with a highlighted low-stock cell
- Barcode field, supplier link and cost and selling price
- **Days left**, **expected stockout date** and **reorder quantity with estimated cost**
- Reorder quantity takes the supplier delivery time and safety stock into account
- Manual stock changes are written to the history as adjustments
- Search box and **Excel (CSV) download** on every table

### 💸 Sales, expenses and profit
- Sales (cash and on credit), purchases and expenses recorded by voice or text
- Reports for **Today, 7 days and 30 days**: sales, gross profit, expenses, net profit
- Product-wise sales and profit table, 7-day sales chart
- Full transaction history with search
- **AI daily summary** read aloud in Urdu, with suggested actions for tomorrow

### 🤝 Udhaar (customer credit)
- Cash udhaar: *"Ali ne 500 udhaar liya"* adds Rs 500 to Ali's balance
- Repayments: *"Ali ne 100 wapis diye"* subtracts Rs 100
- Goods sold on credit also add to the customer's balance
- Customer names are matched without case, so "ali" and "Ali" are the same person
- Repayments larger than the balance are rejected
- Balance table, part-payment box and per-customer history

### 🚚 Suppliers
- Supplier name, phone and typical delivery days
- Products can be linked to a supplier, and delivery time feeds the reorder calculation

### 🚨 Smart alerts
- Low stock, or stock that will finish before the next delivery arrives
- Unusually large sales compared with a product's usual sales
- Possible duplicate entries made within two minutes

### 🌐 Interface
- Mobile-friendly layout with large buttons
- **English / اردو switch** at the top, with right-to-left layout in Urdu

---

## 🧠 How it works

### System architecture

```mermaid
flowchart LR
    U[👤 Shopkeeper] -->|voice or text| F[React + Vite frontend]
    F -->|audio| B[FastAPI backend]
    B -->|speech to text| W[Groq Whisper]
    B -->|understand message| L[Groq LLM]
    B <-->|read and write| S[(Supabase PostgreSQL)]
    B -->|reply text| T[edge-tts Asad voice]
    T -->|audio| F
    F -->|confirm card| U
```

### One voice command, step by step

```mermaid
sequenceDiagram
    participant S as Shopkeeper
    participant F as Frontend
    participant B as FastAPI
    participant AI as Groq (Whisper + LLM)
    participant DB as Supabase
    S->>F: Taps mic: "10 biscuits bikay"
    F->>B: POST /transcribe (audio)
    B->>AI: Whisper
    AI-->>B: Urdu text
    F->>B: POST /parse (text)
    B->>DB: Read products, customers, recent log
    B->>AI: Message + shop data
    AI-->>B: Structured items + short reply
    B-->>F: Items to review
    F-->>S: Confirm card + spoken question
    S->>F: Confirm
    F->>B: POST /confirm (request id + items)
    B->>DB: confirm_tx(): one transaction
    DB-->>B: Saved (or error, nothing changes)
    B-->>F: Fresh data
    F-->>S: "Saved" in Urdu voice
```

### Transaction types

| Type | Meaning | Stock | Udhaar balance | Counts as sale |
|---|---|---|---|---|
| `sale` | Goods sold for cash | − | – | Yes |
| `credit` | Goods sold on udhaar | − | + | Yes |
| `loan` | Cash given on udhaar | – | + | No |
| `payment` | Customer repays udhaar | – | − | No |
| `purchase` | Stock bought from a supplier | + | – | No |
| `expense` | Rent, electricity, transport and so on | – | – | No |
| `adjust` | Manual stock correction | ± | – | No |

### How stock predictions work
For each product, the system takes the average daily sales of the last 7 days.

```
days left      = current stock ÷ average daily sales
stockout date  = today + days left
low stock      = stock ≤ minimum level, or days left ≤ supplier delivery days
reorder qty    = average daily sales × (7 + delivery days) + minimum level − stock
reorder cost   = reorder qty × cost price
```

This is simple on purpose: easy to explain and it works with little data.

---

## 🛠️ Tech stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 19, Vite 7, Tailwind CSS 4, Recharts | Fast, responsive UI and charts |
| Backend | Python, FastAPI | Small, clear API |
| Database | Supabase (PostgreSQL) | Hosted database, transactions in SQL |
| Speech to text | Whisper `whisper-large-v3` via Groq | Fast and accurate for Urdu |
| Language model | `openai/gpt-oss-120b` via Groq | Understands mixed Urdu and English, returns JSON |
| Text to speech | `edge-tts` with `ur-PK-AsadNeural` | Natural male Urdu voice, no key needed |

---

## 📁 Project structure

```
dukaanos/
├── README.md
├── .gitignore
├── docs/
│   └── banner.png              # README banner (screenshots can go here too)
├── backend/
│   ├── main.py                 # FastAPI app: parsing, stats, alerts, endpoints
│   ├── schema.sql              # Tables, sample products, transaction function
│   ├── upgrade.sql             # Suppliers, min stock, barcode, cash udhaar
│   ├── requirements.txt
│   └── .env.example            # Copy to .env and fill in
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx             # All screens: Home, Stock, Udhaar, Suppliers, Report
        └── index.css           # Tailwind and table styles
```

---

## 🗄️ Database design

```mermaid
erDiagram
    SUPPLIERS ||--o{ PRODUCTS : supplies
    PRODUCTS  ||--o{ LOG : "appears in"
    CUSTOMERS ||--o{ LOG : "owes or pays"
    SUPPLIERS { int id PK
        text name
        text phone
        int delivery_days }
    PRODUCTS { int id PK
        text name
        int stock
        int min_stock
        numeric cost
        numeric price
        text barcode
        int supplier_id FK
        bool active }
    CUSTOMERS { text name PK
        numeric balance }
    LOG { int id PK
        text type
        int product_id FK
        text label
        int qty
        numeric total
        numeric cost
        text customer
        timestamptz at }
    REQUESTS { uuid id PK }
```

- **`log`** is the history of everything (sales, expenses, udhaar and so on). Reports are calculated from it.
- **`requests`** stores the ID of every confirmation. A repeated ID makes the second save fail, which prevents duplicates.
- **`confirm_tx()`** is a PostgreSQL function. It checks stock and balances and applies all changes in one transaction.

---

## 🔌 API reference

The backend runs on `http://localhost:8000`. Interactive docs are at `/docs`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/data` | Products, customers, suppliers, 30 days of history, alerts, today's totals |
| POST | `/transcribe` | Audio file in, Urdu text out (Whisper) |
| POST | `/parse` | Text in, proposed transactions and a short reply out |
| POST | `/confirm` | Saves confirmed transactions (`request_id` and `items`) |
| POST | `/products` | Add a product |
| PUT | `/products/{id}` | Edit a product |
| DELETE | `/products/{id}` | Hide a product (history is kept) |
| POST | `/suppliers` | Add a supplier |
| GET | `/summary` | AI daily summary text |
| GET | `/speak?text=...` | Urdu speech audio (MP3) |

---

## 🚀 Getting started

### 1. Install these first

| Tool | Version | Download |
|---|---|---|
| Python | 3.10 or newer | python.org (tick "Add Python to PATH" on Windows) |
| Node.js | 20.19+ (22 LTS recommended) | nodejs.org |
| Git | any | git-scm.com |

You also need a free **[Supabase](https://supabase.com)** account and a free **[Groq](https://console.groq.com)** account.

### 2. Get the code

```bash
git clone https://github.com/<your-username>/dukaanos.git
cd dukaanos
```

### 3. Set up the database

1. Create a new project in Supabase and wait until it is ready.
2. Open **SQL Editor → New query**.
3. Paste everything from `backend/schema.sql` and click **Run**.
4. Paste everything from `backend/upgrade.sql` and click **Run**.
5. Paste this and click **Run** (access rules for the prototype):

```sql
grant select, insert, update on products, customers, log, requests to anon;
create policy demo on products  for all to anon using (true) with check (true);
create policy demo on customers for all to anon using (true) with check (true);
create policy demo on log       for all to anon using (true) with check (true);
create policy demo on requests  for all to anon using (true) with check (true);
alter table products  enable row level security;
alter table customers enable row level security;
alter table log       enable row level security;
alter table requests  enable row level security;
notify pgrst, 'reload schema';
```

### 4. Get your keys

| Value | Where to find it |
|---|---|
| Supabase project URL | Supabase → **Connect**, or Project Settings. Looks like `https://xxxx.supabase.co` |
| Supabase key | Project Settings → **API Keys** → copy the publishable key (a secret key also works) |
| Groq API key | console.groq.com/keys → **Create API Key** (starts with `gsk_`) |

### 5. Run the backend (terminal 1)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env          # Mac/Linux: cp .env.example .env
```

Open `.env` and fill it in (no quotes, no spaces):

```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_KEY=your_key_here
GROQ_API_KEY=gsk_your_key_here
```

Start the server:

```bash
uvicorn main:app --reload
```

Check `http://localhost:8000/data`: you should see a block of JSON with your products.

### 6. Run the frontend (terminal 2)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in Chrome or Edge and allow the microphone when asked.

> Both terminals must stay open while you use the app.
> The frontend expects the backend at `http://localhost:8000`. If you use another port, change `API` at the top of `frontend/src/App.jsx`.

---

## 🎬 Demo script

| Say or type | What should happen |
|---|---|
| `10 biscuits bikay` | Confirm card shows Biscuits ×10, stock 60 → 50 |
| `2 milk bikay` | AI asks: which milk, 500ml or 1 litre? |
| `Ali ne 500 udhaar liya` | Loan card for Ali, Rs 500. After Confirm, Ali owes 500 |
| `Ali ne 100 wapis diye` | Payment card. After Confirm, Ali owes 400 |
| `Bijli ka bill 3000` | Expense card, Rs 3000 |
| `Aaj kitna kamaya?` | Spoken Urdu answer from your real data |

Then open **Report → AI summary** to hear the daily summary, and **Stock** to edit a price in the table.

---

## 🔭 Future improvements

DukaanOS is a hackathon prototype. Here is where we want to take it next:

- 🔐 **Login and multiple shops**, so each owner has a private account
- ☁️ **Online deployment** with Vercel (frontend) and Render (backend)
- 📈 **Machine-learning demand forecasting** with scikit-learn, including seasonal patterns
- 🚚 **Purchase orders and supplier risk prediction** from delivery history
- 🧮 **Expense categories** with weekly and monthly AI summaries
- 📷 **Camera barcode and QR scanning** for fast stock entry
- 💬 **WhatsApp integration** for daily reports, low-stock alerts, payment reminders and voice entries
- 🏬 **Multi-branch management** with stock transfers and combined reports
- 🔊 **Official cloud text-to-speech** for the Urdu voice
- 📱 **Installable mobile app (PWA)** that works with a weak connection

---

## 👥 Team

| Name |
|---|
| **Aimen Tariq** |
| **Muhammad Jameel Butt** |

<p align="center"><i>From voice to business intelligence.</i></p>
