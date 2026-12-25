import postgres from 'postgres';

let client;
let ready;

export async function db() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  client ??= postgres(url, { prepare: false, max: 3, onnotice: () => {} });
  ready ??= createTables(client).catch((e) => { ready = undefined; throw e; });
  await ready;
  return client;
}

async function createTables(sql) {
  await sql`create table if not exists orders (
    id serial primary key,
    created_at timestamptz not null default now(),
    name text not null, phone text not null, city text not null, address text not null,
    payment text not null, txn_id text,
    paid boolean not null default false,
    status text not null default 'new',
    total integer not null,
    delivery_date date not null
  )`;
  await sql`create table if not exists order_items (
    id serial primary key,
    order_id integer not null references orders(id) on delete cascade,
    title text not null, size text not null,
    qty integer not null, price integer not null,
    image bytea
  )`;
}
