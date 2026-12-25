'use client';
import { useEffect, useState } from 'react';
import { AREAS, MAX_CUSTOM, MAX_QTY, PAYMENTS, POSTERS, SIZES, nextMonday, prettyDate } from '@/lib/catalog';

const WALLETS = { esewa: process.env.NEXT_PUBLIC_ESEWA_ID, khalti: process.env.NEXT_PUBLIC_KHALTI_ID };
const FILTERS = ['All', ...new Set(POSTERS.map((p) => p.category))];

// Shrinks a photo in the browser so it fits within Vercel's upload limit.
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  for (const [side, quality] of [[2000, 0.85], [1800, 0.75], [1400, 0.7]]) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (blob.size <= 1_300_000) return blob;
  }
  throw new Error('too large');
}

function Card({ poster, onAdd }) {
  const [size, setSize] = useState('A4');
  return (
    <li className="card">
      <img src={poster.image} alt={`${poster.title} poster`} loading="lazy" />
      <h3>{poster.title}</h3>
      <div className="row">
        <select value={size} onChange={(e) => setSize(e.target.value)} aria-label={`Size for ${poster.title}`}>
          {Object.entries(SIZES).map(([k, s]) => <option key={k} value={k}>{s.label} · Rs {s.price}</option>)}
        </select>
        <button onClick={() => onAdd({ id: poster.id, title: poster.title, size, preview: poster.image })}>Add</button>
      </div>
    </li>
  );
}

export default function Shop() {
  const [filter, setFilter] = useState('All');
  const [cart, setCart] = useState([]);
  const [open, setOpen] = useState(false);
  const [payment, setPayment] = useState('cod');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [delivery, setDelivery] = useState('');
  const [customSize, setCustomSize] = useState('A4');
  const [customError, setCustomError] = useState('');

  useEffect(() => setDelivery(prettyDate(nextMonday())), []);

  const count = cart.reduce((n, i) => n + i.qty, 0);
  const total = cart.reduce((n, i) => n + i.qty * SIZES[i.size].price, 0);

  function add(item) {
    setDone(null);
    const key = item.blob ? crypto.randomUUID() : `${item.id}-${item.size}`;
    setCart((c) =>
      c.some((i) => i.key === key)
        ? c.map((i) => (i.key === key ? { ...i, qty: Math.min(MAX_QTY, i.qty + 1) } : i))
        : [...c, { ...item, key, qty: 1 }],
    );
  }
  const change = (key, by) =>
    setCart((c) => c.map((i) => (i.key === key ? { ...i, qty: Math.min(MAX_QTY, i.qty + by) } : i)).filter((i) => i.qty > 0));

  async function addCustom(e) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setCustomError('');
    if (cart.filter((i) => i.blob).length >= MAX_CUSTOM) setCustomError(`Up to ${MAX_CUSTOM} custom designs per order.`);
    else {
      try {
        const blob = await shrink(file);
        add({ title: 'Custom design', size: customSize, blob, preview: URL.createObjectURL(blob) });
        setOpen(true);
      } catch {
        setCustomError('That file could not be used. Try a JPG or PNG picture.');
      }
    }
    input.value = '';
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const fields = Object.fromEntries(new FormData(e.target));
    const data = new FormData();
    const items = cart.map((i, n) => {
      if (!i.blob) return { id: i.id, size: i.size, qty: i.qty };
      data.append(`file${n}`, i.blob, `custom${n}.jpg`);
      return { fileKey: `file${n}`, size: i.size, qty: i.qty };
    });
    data.append('order', JSON.stringify({ ...fields, payment, items }));
    try {
      const res = await fetch('/api/orders', { method: 'POST', body: data });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setDone(json);
      setCart([]);
    } catch (err) {
      setError(err.message || 'Could not send the order. Check your internet and try again.');
    }
    setBusy(false);
  }

  return (
    <>
      <header className="bar">
        <a href="#top" className="logo">Chitra Ghar</a>
        <button onClick={() => setOpen(true)}>Cart ({count})</button>
      </header>

      <main id="top">
        <section className="hero">
          <h1>Posters for your wall, from Rs 20</h1>
          <p>Anime, cars, legends or your own design. Delivered every Monday in Dhulikhel and Bhaktapur.</p>
          <p className="chips"><span>A4 · Rs 40</span><span>A6 · Rs 20</span><span>COD · eSewa · Khalti</span></p>
        </section>

        <nav className="filters" aria-label="Poster categories">
          {FILTERS.map((f) => <button key={f} className={f === filter ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}
        </nav>

        <ul className="grid">
          {POSTERS.filter((p) => filter === 'All' || p.category === filter).map((p) => <Card key={p.id} poster={p} onAdd={add} />)}
        </ul>

        <section className="custom">
          <h2>Print your own design</h2>
          <p>Upload a picture and we will print it at the same price. A sharp, large image prints best.</p>
          <div className="row">
            <select value={customSize} onChange={(e) => setCustomSize(e.target.value)} aria-label="Custom poster size">
              {Object.entries(SIZES).map(([k, s]) => <option key={k} value={k}>{s.label} · Rs {s.price}</option>)}
            </select>
            <input type="file" accept="image/*" onChange={addCustom} aria-label="Upload your design" />
          </div>
          {customError && <p className="error">{customError}</p>}
        </section>
      </main>

      {open && (
        <div className="overlay" onClick={() => setOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Cart">
            <div className="row between"><h2>Your cart</h2><button onClick={() => setOpen(false)}>Close</button></div>

            {done ? (
              <div className="success">
                <h3>Order #{done.id} placed</h3>
                <p>Total Rs {done.total}. It will be delivered on {prettyDate(done.delivery)}. We will call you if we need anything.</p>
              </div>
            ) : cart.length === 0 ? (
              <p>Your cart is empty. Add a poster to get started.</p>
            ) : (
              <>
                <ul className="lines">
                  {cart.map((i) => (
                    <li key={i.key}>
                      <img src={i.preview} alt="" />
                      <div><strong>{i.title}</strong><br />{i.size} · Rs {SIZES[i.size].price}</div>
                      <div className="qty">
                        <button onClick={() => change(i.key, -1)} aria-label={`One less ${i.title}`}>−</button>
                        <span>{i.qty}</span>
                        <button onClick={() => change(i.key, 1)} aria-label={`One more ${i.title}`}>+</button>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="total">Total: Rs {total}</p>
                {delivery && <p>Delivery on {delivery}</p>}

                <form onSubmit={submit}>
                  <label>Name<input name="name" required maxLength={80} autoComplete="name" /></label>
                  <label>Mobile number<input name="phone" required inputMode="tel" autoComplete="tel" placeholder="98XXXXXXXX" /></label>
                  <label>Area<select name="city">{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
                  <label>Address / landmark<input name="address" required maxLength={200} /></label>
                  <fieldset>
                    <legend>Payment</legend>
                    {Object.entries(PAYMENTS).map(([k, label]) => (
                      <label key={k} className="radio">
                        <input type="radio" name="pay" checked={payment === k} onChange={() => setPayment(k)} />{label}
                      </label>
                    ))}
                  </fieldset>
                  {payment !== 'cod' && (
                    <div className="wallet">
                      <p>
                        {WALLETS[payment]
                          ? <>Send <strong>Rs {total}</strong> to {PAYMENTS[payment]} ID <strong>{WALLETS[payment]}</strong>, then enter the transaction ID.</>
                          : <>{PAYMENTS[payment]} is not set up yet. Please choose cash on delivery.</>}
                      </p>
                      {WALLETS[payment] && <label>Transaction ID<input name="txnId" required maxLength={60} /></label>}
                    </div>
                  )}
                  {error && <p className="error" role="alert">{error}</p>}
                  <button className="primary" disabled={busy || (payment !== 'cod' && !WALLETS[payment])}>
                    {busy ? 'Placing order…' : `Place order · Rs ${total}`}
                  </button>
                </form>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
