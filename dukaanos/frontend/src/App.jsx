import { useEffect, useRef, useState } from 'react'
import Landing from './Landing'
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts'

const API = 'http://localhost:8000'
const UR = { Home: 'ہوم', Stock: 'سٹاک', Udhaar: 'ادھار', Report: 'رپورٹ', Speak: 'بولیں', Stop: 'روکیں', Send: 'بھیجیں', Confirm: 'تصدیق', Cancel: 'منسوخ',
  'Sales today': 'آج کی سیل', 'Gross profit': 'کل منافع', Expenses: 'خرچہ', 'Net profit': 'خالص منافع', 'Best seller': 'سب سے زیادہ بکا', 'days left': 'دن باقی',
  'Add product': 'نئی چیز', name: 'نام', stock: 'سٹاک', cost: 'خرید قیمت', price: 'فروخت قیمت', 'Type or ask…': 'لکھیں یا پوچھیں…', 'Received in full': 'پورا وصول ہوا',
  sale: 'فروخت', loan: 'نقد ادھار', adjust: 'سٹاک درستگی', Suppliers: 'سپلائر', Customer: 'گاہک', Balance: 'باقی', Date: 'تاریخ', Type: 'قسم', Item: 'تفصیل', Amount: 'رقم', Search: 'تلاش', Product: 'چیز', 'Min stock': 'کم از کم', Reorder: 'منگوائیں', Sold: 'بکا', Profit: 'منافع', Today: 'آج', '7 days': '۷ دن', '30 days': '۳۰ دن', 'AI summary': 'آج کا خلاصہ', purchase: 'خریداری', expense: 'خرچہ', credit: 'ادھار فروخت', payment: 'ادھار وصولی' }

async function call(path, body, method) {
  const isForm = body instanceof FormData
  const res = await fetch(API + path, (body || method) && { method: method || 'POST', body: isForm ? body : JSON.stringify(body), headers: isForm ? {} : { 'Content-Type': 'application/json' } })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.detail || 'Server error. Check the backend terminal.')
  return json
}
const Row = ({ a, b }) => <div className="flex justify-between gap-3"><span>{a}</span><b dir="ltr">{b}</b></div>
const when = s => new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

// Excel-style table: search box, borders, CSV export
function Table({ name, heads, rows, t }) {
  const [q, setQ] = useState('')
  const shown = rows.filter(r => r.text.join(' ').toLowerCase().includes(q.toLowerCase()))
  const csv = () => {
    const cell = v => `"${String(v ?? '').replace(/^([=+@])/, "'$1").replace(/"/g, '""')}"`
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + [heads.map(t), ...shown.map(r => r.text)].map(l => l.map(cell).join(',')).join('\n')], { type: 'text/csv' }))
    a.download = name + '.csv'; a.click()
  }
  return <div className="space-y-2">
    <div className="flex gap-2"><input placeholder={t('Search')} value={q} onChange={e => setQ(e.target.value)} /><button className="btn" onClick={csv}>Excel</button></div>
    <div className="overflow-x-auto"><table><thead><tr>{heads.map(h => <th key={h}>{t(h)}</th>)}</tr></thead>
      <tbody>{shown.map(r => <tr key={r.key}>{(r.cells || r.text).map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></div>
  </div>
}

const FIELDS = ['name', 'stock', 'min_stock', 'cost', 'price', 'barcode']
function StockRow({ p, suppliers, onSave, onDelete }) {
  const [v, setV] = useState(p), [sure, setSure] = useState(false)
  const changed = [...FIELDS, 'supplier_id'].some(k => String(v[k] ?? '') !== String(p[k] ?? ''))
  return <>
    {FIELDS.map(k => <td key={k} className={k === 'stock' && p.low ? 'bg-orange-200' : ''}><input type={['name', 'barcode'].includes(k) ? 'text' : 'number'} min="0" aria-label={k} value={v[k] ?? ''} onChange={e => setV({ ...v, [k]: e.target.value })} /></td>)}
    <td><select value={v.supplier_id ?? ''} onChange={e => setV({ ...v, supplier_id: e.target.value || null })}><option value="">-</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></td>
    <td>{p.days_left ?? '-'}</td><td>{p.stockout ?? '-'}</td><td>{p.reorder ? `${p.reorder} (Rs ${p.reorder * p.cost})` : '-'}</td>
    <td><button className="btn" disabled={!changed} onClick={() => onSave(v)}>✓</button> <button className="btn" onClick={() => sure ? onDelete() : setSure(true)}>{sure ? 'Delete?' : '🗑'}</button></td>
  </>
}

export default function App() {
  const [landing, setLanding] = useState(true), [heard, setHeard] = useState(null)
  const [ur, setUr] = useState(false), [tab, setTab] = useState('Home'), [data, setData] = useState(null)
  const [text, setText] = useState(''), [reply, setReply] = useState(''), [pending, setPending] = useState(null)
  const [context, setContext] = useState(''), [rec, setRec] = useState(false), [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ name: '', stock: '', cost: '', price: '' }), [sup, setSup] = useState({ name: '', phone: '', delivery_days: 2 })
  const [range, setRange] = useState(1), [paid, setPaid] = useState({}), [summary, setSummary] = useState('')
  const recorder = useRef(null), player = useRef(new Audio()), handle = useRef(null), listen = useRef(null)
  const [err, setErr] = useState(''), [voice, setVoice] = useState(true), [speaking, setSpeaking] = useState(false), voiceOn = useRef(true), last = useRef('')
  const [level, setLevel] = useState(0), [chat, setChat] = useState([]), [find, setFind] = useState('')
  const t = k => (ur && UR[k]) || k
  const say = (s, again) => { setReply(s); setChat(c => [...c, { ai: true, text: s }].slice(-6)); last.current = s; player.current.onended = () => { setSpeaking(false); if (again) listen.current() }; if (!voiceOn.current) return setSpeaking(false); player.current.src = `${API}/speak?text=${encodeURIComponent(s)}`; player.current.play().then(() => setSpeaking(true)).catch(() => setSpeaking(false)) }
  const stopVoice = () => { player.current.onended = null; player.current.pause(); setSpeaking(false) }
  const toggleVoice = () => { voiceOn.current = !voiceOn.current; setVoice(voiceOn.current); if (!voiceOn.current) stopVoice() }
  const replay = () => { stopVoice(); if (last.current) { voiceOn.current = true; setVoice(true); player.current.src = `${API}/speak?text=${encodeURIComponent(last.current)}`; player.current.play().then(() => setSpeaking(true)).catch(() => {}); player.current.onended = () => setSpeaking(false) } }
  const run = async fn => { setBusy(true); setErr(''); try { await fn() } catch (e) { setErr(e.message || 'Something went wrong'); setReply(e.message) } setBusy(false) }
  useEffect(() => { document.documentElement.dir = ur ? 'rtl' : 'ltr' }, [ur])
  useEffect(() => { run(async () => setData(await call('/data'))) }, [])

  const send = message => message.trim() && run(async () => {
    const r = await call('/parse', { text: message, context: pending ? `${context}\nUnsaved entry: ${JSON.stringify(pending.items)}` : context })
    const items = r.items || []
    setHeard({ ur: r.said_ur, roman: r.said_roman })
    setPending(old => items.length ? { id: old?.id || crypto.randomUUID(), said: message, items } : old)
    setContext(items.length ? '' : `${context}\nUser: ${message}\nAssistant: ${r.reply}`.slice(-1500))
    setText(''); setChat(c => [...c, { text: r.said_ur || message, roman: r.said_roman }].slice(-8)); say(r.reply, items.length > 0 || r.ask)
  })
  const save = (items, id = crypto.randomUUID()) => run(async () => {
    setData(await call('/confirm', { request_id: id, items: items.map(i => { const p = d.products.find(x => x.id === i.product_id); return { ...i, price: i.price ?? (p && ['sale', 'credit', 'purchase'].includes(i.type) ? (i.type === 'purchase' ? p.cost : p.price) : null) } }) })); setErr(''); setChat(c => [...c, { ai: true, text: '✅ محفوظ ہو گیا' }]); setPending(null); say('ٹھیک ہے، محفوظ کر لیا۔')
  })
  handle.current = said => {
    const words = said.replace(/[۔.!؟?,،]/g, ' ').trim().split(/\s+/), no = /نہیں|نہ|کینسل|nahi|nahin|no|cancel|ghalat|غلط/i.test(said)
    if (pending && words.length <= 4 && !no && /ہاں|جی|ٹھیک|درست|haan|han|ji|yes|confirm|theek|sahi|save/i.test(said)) return save(pending.items, pending.id)
    if (pending && words.length <= 3 && no) { setPending(null); setContext(''); return say('ٹھیک ہے، منسوخ کر دیا۔') }
    return send(said)
  }
  const mic = async () => {
    if (rec) return recorder.current.stop()
    player.current.pause()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream), chunks = []
      const audio = new AudioContext(), node = audio.createAnalyser(), buf = new Uint8Array(node.fftSize)
      audio.createMediaStreamSource(stream).connect(node)
      let spoke = false, quiet = Date.now()
      const timer = setInterval(() => {
        node.getByteTimeDomainData(buf)
        const loud = Math.max(...buf.map(v => Math.abs(v - 128))) / 128
        setLevel(loud)
        if (loud > 0.08) { spoke = true; quiet = Date.now() }
        if (Date.now() - quiet > (spoke ? 1800 : 7000)) r.stop()
      }, 100)
      r.ondataavailable = e => chunks.push(e.data)
      r.onstop = () => {
        setRec(false); stream.getTracks().forEach(x => x.stop()); clearInterval(timer); audio.close(); setLevel(0)
        if (!spoke) return
        const fd = new FormData(); fd.append('file', new Blob(chunks, { type: r.mimeType }), r.mimeType.includes('mp4') ? 'a.mp4' : 'a.webm')
        run(async () => { const { text } = await call('/transcribe', fd); await handle.current(text) })
      }
      recorder.current = r; r.start(); setRec(true)
    } catch { setReply('Allow the microphone, or type instead.') }
  }
  listen.current = () => recorder.current?.state !== 'recording' && mic()
  const quick = (p, type) => setPending(old => {
    const items = old?.items || [], hit = items.find(i => i.product_id === p.id && i.type === type)
    return { id: old?.id || crypto.randomUUID(), items: hit ? items.map(i => i === hit ? { ...i, qty: i.qty + 1 } : i) : [...items, { type, product_id: p.id, qty: 1 }] }
  })
  const edit = (n, k, v) => setPending({ ...pending, items: pending.items.map((i, x) => x === n ? { ...i, [k]: v === '' ? null : +v } : i) })
  const d = data
  const update = (path, body, method) => run(async () => setData(await call(path, body, method)))
  const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - range + 1)
  const logs = d ? d.log.filter(r => new Date(r.at) >= start) : []
  const sold = logs.filter(r => r.type === 'sale' || r.type === 'credit')
  const sum = (a, k = 'total') => Math.round(a.reduce((n, r) => n + Number(r[k]), 0))
  const expenses = sum(logs.filter(r => r.type === 'expense')), profit = sum(sold) - sum(sold, 'cost')
  const byProduct = Object.values(sold.reduce((m, r) => { const x = m[r.label] ||= { label: r.label, qty: 0, total: 0, cost: 0 }; x.qty += r.qty; x.total += +r.total; x.cost += +r.cost; return m }, {})).sort((a, b) => b.total - a.total)
  const chart = [...Array(7)].map((_, i) => { const day = new Date(); day.setDate(day.getDate() - 6 + i); return { day: day.toLocaleDateString('en', { weekday: 'short' }), sales: sum((d?.log || []).filter(r => ['sale', 'credit'].includes(r.type) && new Date(r.at).toDateString() === day.toDateString())) } })
  const history = (rows, name) => <Table name={name} t={t} heads={['Date', 'Type', 'Item', 'Customer', 'Amount']} rows={rows.map(r => ({ key: r.id, text: [when(r.at), t(r.type), r.qty ? `${r.qty} × ${r.label}` : r.label, r.customer || '', r.total] }))} />
  const low = d?.products.filter(p => p.low) || []

  if (landing) return <Landing onOpen={() => setLanding(false)} />

  return <main className={`${tab === 'Home' ? 'max-w-5xl' : 'max-w-6xl'} mx-auto p-4 pb-24 space-y-3`}>
    <header className="flex justify-between items-center"><button className="brand" onClick={() => setLanding(true)}>DukaanOS</button><button className="btn" onClick={() => setUr(!ur)}>{ur ? 'English' : 'اردو'}</button></header>
    {reply && tab !== 'Home' && <div className="card" role="status" dir="auto">{reply}</div>}
    {!d ? <p>…</p> : tab === 'Home' ? <>
      {err && <div role="alert" className="errbar">⚠️ {err}</div>}
      <div className="split"><div className="left">
      <section className="stage">
        <button onClick={mic} disabled={busy} className={`orb ${rec ? 'on' : ''}`} style={{ '--l': level }}>{busy ? '…' : rec ? '●' : '🎤'}</button>
        <p>{busy ? 'Soch raha hoon…' : rec ? 'Sun raha hoon…' : 'Dabayein aur bolein'}</p>
      </section>
      <div className="speaker"><button onClick={toggleVoice} aria-pressed={voice}>{voice ? '🔊 Voice on' : '🔇 Voice off'}</button>
        <button onClick={speaking ? stopVoice : replay} disabled={!last.current && !speaking}>{speaking ? '⏹ Stop' : '▶ Play again'}</button></div>
      </div><div className="right">
      {!chat.length && reply && <div className="card">{reply}</div>}
      <div className="thread" aria-live="polite">{chat.map((m, n) => <div key={n} className={m.ai ? 'bubble ai' : 'bubble'}><p className="urdu" dir="auto">{m.text}</p>{m.roman && <small dir="ltr">{m.roman}</small>}</div>)}</div>
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); handle.current(text) }}>
        <input dir="auto" aria-label={t('Type or ask…')} placeholder="2 carton 7up liye, 1000 ka carton" value={text} onChange={e => setText(e.target.value)} />
        <button className="btn main" disabled={busy}>{t('Send')}</button>
      </form>
      <div className="flex flex-wrap gap-2">{['Aaj kitni sale hui?', 'Kya order karna chahiye?', 'Mera profit kam kyun hua?'].map(q => <button key={q} className="chip" disabled={busy} onClick={() => send(q)}>{q}</button>)}</div>
      {pending && <div className="card">
        {pending.items.map((i, n) => { const p = d.products.find(x => x.id === i.product_id); return <div key={n}>
          <b>{t(i.type)}: {p?.name || i.new_name || i.customer || i.note} {(p || i.new_name) && i.customer} {!p && i.new_name && <span className="new">New item</span>}</b>
          {p || i.new_name ? <div className="flex gap-2">
            <label>Qty<input type="number" min="1" value={i.qty ?? ''} onChange={e => edit(n, 'qty', e.target.value)} /></label>
            <label>{t('price')}<input type="number" min="0" value={i.price ?? (p ? (i.type === 'purchase' ? p.cost : p.price) : '')} onChange={e => edit(n, 'price', e.target.value)} /></label>
          </div> : <input type="number" min="1" aria-label="Amount" value={i.amount ?? ''} onChange={e => edit(n, 'amount', e.target.value)} />}
          {i.cartons && <Row a="Carton" b={`${i.cartons} × ${i.pack_size}`} />}
          {p && i.type === 'remove_product' && <p>Product will be removed</p>}
          {p && !['remove_product', 'add_product'].includes(i.type) && <Row a={t('Stock')} b={`${p.stock} → ${p.stock + (i.type === 'purchase' ? 1 : -1) * (i.qty || 0)}`} />}
        </div> })}
        <div className="flex gap-2"><button className="btn main flex-1" disabled={busy || pending.items.some(i => i.new_name && !i.product_id && !(i.price > 0 && i.qty > 0))} onClick={() => save(pending.items, pending.id)}>{t('Confirm')}</button><button className="btn" onClick={() => setPending(null)}>{t('Cancel')}</button></div>
      </div>}
      </div></div>
      <input placeholder="Shelf mein dhoondein: 7up, chai…" value={find} onChange={e => setFind(e.target.value)} />
      <div className="shelf">{d.products.filter(p => `${p.name} ${p.name_ur} ${p.aliases}`.toLowerCase().includes(find.toLowerCase())).slice(0, 12).map(p => <div key={p.id} className={p.low ? 'tile low' : 'tile'}>
        <b>{p.name}</b><span>Rs {p.price}, {p.stock} left</span>
        <div><button onClick={() => quick(p, 'sale')}>Sell</button><button onClick={() => quick(p, 'purchase')}>Add</button></div>
      </div>)}</div>
      <div className="card"><Row a={t('Sales today')} b={`Rs ${d.today.sales}`} /><Row a={t('Net profit')} b={`Rs ${d.today.net}`} /></div>
      {low.length > 0 && <div className="card !bg-orange-50"><b>{t('Reorder')}</b>{low.map(p => <Row key={p.id} a={p.name} b={p.stock} />)}</div>}
      {d.alerts.map((a, i) => <div key={i} className="card !bg-red-100" dir="ltr">⚠ {a}</div>)}
    </> : tab === 'Stock' ? <>
      <div className="overflow-x-auto"><table><thead><tr>{['name', 'stock', 'Min stock', 'cost', 'price', 'Barcode', 'Suppliers', 'days left', 'Stockout', 'Reorder', ''].map(h => <th key={h}>{t(h)}</th>)}</tr></thead>
        <tbody>{d.products.map(p => <tr key={JSON.stringify(p)}><StockRow p={p} suppliers={d.suppliers} onSave={v => update(`/products/${p.id}`, v, 'PUT')} onDelete={() => update(`/products/${p.id}`, undefined, 'DELETE')} /></tr>)}</tbody></table></div>
      <form className="card grid grid-cols-2 md:grid-cols-5 gap-2 !space-y-0" onSubmit={e => { e.preventDefault(); run(async () => { setData(await call('/products', form)); setForm({ name: '', stock: '', cost: '', price: '' }) }) }}>
        {Object.keys(form).map(k => <input key={k} required type={k === 'name' ? 'text' : 'number'} min="0" aria-label={t(k)} placeholder={t(k)} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} />)}
        <button className="btn main">{t('Add product')}</button>
      </form>
    </> : tab === 'Udhaar' ? <>
      <div className="card"><Row a={t('Udhaar')} b={`Rs ${sum(d.customers, 'balance')}`} /></div>
      <Table name="udhaar" t={t} heads={['Customer', 'Balance', 'payment']} rows={d.customers.map(c => ({ key: c.name, text: [c.name, c.balance],
        cells: [c.name, <b>Rs {c.balance}</b>, c.balance > 0 && <div className="flex gap-2"><input type="number" min="1" max={c.balance} placeholder={t('Amount')} value={paid[c.name] || ''} onChange={e => setPaid({ ...paid, [c.name]: e.target.value })} />
          <button className="btn" disabled={busy || !(paid[c.name] > 0)} onClick={() => run(async () => { setData(await call('/confirm', { request_id: crypto.randomUUID(), items: [{ type: 'payment', customer: c.name, amount: +paid[c.name] }] })); setPaid({}) })}>✓</button></div>] }))} />
      {history(d.log.filter(r => r.customer), 'udhaar-history')}
      <small>30 days</small>
    </> : tab === 'Suppliers' ? <>
      <Table name="suppliers" t={t} heads={['name', 'Phone', 'Delivery days']} rows={d.suppliers.map(s => ({ key: s.id, text: [s.name, s.phone, s.delivery_days] }))} />
      <form className="card" onSubmit={e => { e.preventDefault(); run(async () => { setData(await call('/suppliers', sup)); setSup({ name: '', phone: '', delivery_days: 2 }) }) }}>
        {[['name', 'name'], ['phone', 'Phone'], ['delivery_days', 'Delivery days']].map(([k, label]) => <label key={k} className="block">{t(label)}<input required={k !== 'phone'} type={k === 'delivery_days' ? 'number' : 'text'} min="0" value={sup[k]} onChange={e => setSup({ ...sup, [k]: e.target.value })} /></label>)}
        <button className="btn main w-full">+</button>
      </form>
    </> : <>
      <div className="flex gap-2">{[[1, 'Today'], [7, '7 days'], [30, '30 days']].map(([n, l]) => <button key={n} className={`btn flex-1 ${range === n ? 'main' : ''}`} onClick={() => setRange(n)}>{t(l)}</button>)}</div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">{[['Sales today', sum(sold)], ['Gross profit', profit], ['Expenses', expenses], ['Net profit', profit - expenses]].map(([k, v]) => <div key={k} className="card"><small>{range === 1 || k !== 'Sales today' ? t(k) : t('sale')}</small><div className="text-2xl font-bold" dir="ltr">Rs {v}</div></div>)}</div>
      <button className="btn main" disabled={busy} onClick={() => run(async () => { const { text } = await call('/summary'); setSummary(text); player.current.src = `${API}/speak?text=${encodeURIComponent(text.slice(0, 500))}`; player.current.play().catch(() => {}) })}>{t('AI summary')}</button>
      {summary && <div className="card whitespace-pre-wrap" dir="auto">{summary}</div>}
      <div className="card h-56" dir="ltr"><ResponsiveContainer><BarChart data={chart}><XAxis dataKey="day" /><Tooltip /><Bar dataKey="sales" fill="#065f46" /></BarChart></ResponsiveContainer></div>
      <Table name="product-profit" t={t} heads={['Product', 'Sold', 'Amount', 'Profit']} rows={byProduct.map(x => ({ key: x.label, text: [x.label, x.qty, x.total, Math.round(x.total - x.cost)] }))} />
      {history(logs, 'transactions')}
    </>}
    <nav className="fixed bottom-0 inset-x-0 flex gap-1 bg-white p-2">{['Home', 'Stock', 'Udhaar', 'Suppliers', 'Report'].map(k => <button key={k} className={`btn flex-1 ${tab === k ? 'main' : ''}`} onClick={() => setTab(k)}>{t(k)}</button>)}</nav>
  </main>
}
