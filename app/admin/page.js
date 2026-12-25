import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { PAYMENTS, prettyDate } from '@/lib/catalog';
import { login, logout, updateOrder } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Orders · Chitra Ghar', robots: { index: false } };

export default async function Admin({ searchParams }) {
  if (!(await isAdmin())) {
    const { wrong } = await searchParams;
    return (
      <main className="login">
        <h1>Orders dashboard</h1>
        <form action={login}>
          <label>Password<input type="password" name="password" required autoComplete="current-password" /></label>
          {wrong && <p className="error">Wrong password.</p>}
          {!process.env.ADMIN_PASSWORD && <p className="error">Set ADMIN_PASSWORD in your environment variables first.</p>}
          <button className="primary">Log in</button>
        </form>
      </main>
    );
  }

  const sql = await db();
  const [stats] = await sql`select
      count(*)::int as total,
      (count(*) filter (where (created_at at time zone 'Asia/Kathmandu')::date = (now() at time zone 'Asia/Kathmandu')::date))::int as today,
      (count(*) filter (where status = 'new'))::int as pending,
      (count(*) filter (where status = 'delivered'))::int as delivered,
      coalesce(sum(total) filter (where status <> 'cancelled'), 0)::int as sales
    from orders`;
  const toPrint = await sql`select i.title, i.size, sum(i.qty)::int as qty
    from order_items i join orders o on o.id = i.order_id
    where o.status = 'new' group by i.title, i.size order by i.title, i.size`;
  // All pending orders, plus the 100 latest others.
  const orders = await sql`select *, delivery_date::text as delivery from orders
    where status = 'new' or id in (select id from orders where status <> 'new' order by id desc limit 100)
    order by id desc`;
  const items = orders.length
    ? await sql`select id, order_id, title, size, qty, image is not null as custom
        from order_items where order_id in ${sql(orders.map((o) => o.id))} order by id`
    : [];

  const cards = [
    ['Orders placed', stats.total], ['Placed today', stats.today], ['Pending', stats.pending],
    ['Delivered', stats.delivered], ['Sales', `Rs ${stats.sales}`],
  ];

  return (
    <main className="admin">
      <div className="row between">
        <h1>Orders dashboard</h1>
        <form action={logout}><button>Log out</button></form>
      </div>
      <ul className="stats">{cards.map(([label, value]) => <li key={label}><span>{label}</span><strong>{value}</strong></li>)}</ul>

      <h2>To print (pending orders)</h2>
      {toPrint.length === 0 ? <p>Nothing to print.</p> : (
        <ul>{toPrint.map((p) => <li key={p.title + p.size}>{p.qty} × {p.title} ({p.size})</li>)}</ul>
      )}

      <h2>Orders</h2>
      {orders.length === 0 && <p>No orders yet. New orders appear here when you refresh.</p>}
      <ul className="orders">
        {orders.map((o) => (
          <li key={o.id} className={o.status}>
            <div className="row between">
              <strong>#{o.id} · {o.name}</strong>
              <span className="badge">{o.status === 'new' ? 'pending' : o.status}</span>
            </div>
            <p><a href={`tel:${o.phone}`}>{o.phone}</a> · {o.address}, {o.city}</p>
            <p>Deliver {prettyDate(o.delivery)}</p>
            <ul>
              {items.filter((i) => i.order_id === o.id).map((i) => (
                <li key={i.id}>{i.qty} × {i.title} ({i.size}){i.custom && <> · <a href={`/admin/image/${i.id}`} target="_blank">view image</a></>}</li>
              ))}
            </ul>
            <p><strong>Rs {o.total}</strong> · {PAYMENTS[o.payment]}{o.txn_id && ` · Txn ${o.txn_id}`} · {o.paid ? 'Paid' : 'Not paid'}</p>
            <form action={updateOrder} className="row">
              <input type="hidden" name="id" value={o.id} />
              <button name="action" value="paid">{o.paid ? 'Mark unpaid' : 'Mark paid'}</button>
              {o.status !== 'delivered' && <button name="action" value="delivered">Mark delivered</button>}
              {o.status !== 'cancelled' && <button name="action" value="cancelled">Cancel</button>}
              {o.status !== 'new' && <button name="action" value="new">Reopen</button>}
            </form>
          </li>
        ))}
      </ul>
    </main>
  );
}
