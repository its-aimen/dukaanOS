import { useState } from 'react'

const DEMO = [
  ['Sell', '2 Pepsi 500ml bech di', 'پیپسی کی دو بوتلیں بیچ دیں', 24, 22, 'Sale recorded, Rs 180'],
  ['Restock', '2 carton 7up liye', 'سیون اپ کے دو کارٹن لیے', 24, 36, 'It asks the carton price, then adds 12 bottles'],
  ['Damage', 'Ek bottle toot gayi', 'ایک بوتل ٹوٹ گئی', 24, 23, 'Removed from stock, not counted as a sale'],
  ['Udhaar', 'Ali ko ek Surf udhaar do', 'علی کو ایک سرف ادھار دو', 24, 23, 'Ali’s balance goes up'],
]
const FEATURES = [
  ['🎙️', 'Voice commands', 'Speak Urdu, Roman Urdu or English. It writes both scripts.'],
  ['💬', 'Asks when unsure', 'Missing price or carton size? It asks aloud and listens.'],
  ['📦', 'Live inventory', 'Sell, restock, add or remove products.'],
  ['🧮', 'Carton counting', 'Turns cartons into pieces and works out the unit cost.'],
  ['🔔', 'Low-stock alerts', 'Warns you before an item runs out.'],
  ['🔮', 'Run-out estimates', 'Uses recent sales to suggest what to reorder.'],
  ['📊', 'Profit dashboard', 'Sales, expenses, profit and a weekly chart.'],
  ['🤝', 'Udhaar khata', 'Who owes you, and what they have paid back.'],
  ['🚚', 'Suppliers', 'Who sells you each item and how long delivery takes.'],
  ['🧠', 'Ask your shop', '“Kya order karna chahiye?” gets a plain answer.'],
  ['🛡️', 'Entry checks', 'Flags duplicate or unusually large sales.'],
  ['📄', 'Excel export', 'Download your records any time.'],
]

export default function Landing({ onOpen }) {
  const [n, setN] = useState(0)
  const [, said, ur, before, after, result] = DEMO[n]
  return <div className="land" dir="ltr">
    <header className="hero">
      <div>
        <b className="logo">DukaanOS</b>
        <h1>Bolo. Dukaan khud hisaab rakhegi.</h1>
        <p>Run your whole shop by talking to it.</p>
      </div>
      <div className="demo">
        <div className="tabs">{DEMO.map(([name], i) => <button key={name} aria-pressed={i === n} onClick={() => setN(i)}>{name}</button>)}</div>
        <div key={n} className="pop">
          <p className="urdu" dir="rtl">{ur}</p>
          <p>“{said}”</p>
          <div className="count"><s>{before}</s><strong>{after}</strong><span>in stock</span></div>
          <p>{result}</p>
        </div>
        <small>Example. Tap a tab to try another.</small>
      </div>
    </header>
    <div className="center"><button className="cta" onClick={onOpen}>🏪 Open my shop</button></div>
    <section>
      <h2>Everything your shop needs</h2>
      <div className="grid">{FEATURES.map(([icon, title, body]) => <article key={title} tabIndex="0"><i>{icon}</i><h3>{title}</h3><p>{body}</p></article>)}</div>
    </section>
    <div className="center"><button className="cta" onClick={onOpen}>Start talking to your shop</button></div>
  </div>
}
