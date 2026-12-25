import { db } from '@/lib/db';
import { AREAS, MAX_CUSTOM, MAX_QTY, PAYMENTS, POSTERS, SIZES, nextMonday } from '@/lib/catalog';

const fail = (error, status = 400) => Response.json({ error }, { status });
const text = (v, max) => String(v ?? '').trim().slice(0, max);

export async function POST(request) {
  let form, body;
  try {
    form = await request.formData();
    body = JSON.parse(form.get('order'));
  } catch {
    return fail('Could not read the order.');
  }

  const name = text(body?.name, 80);
  const phone = text(body?.phone, 20).replace(/[\s-]/g, '').replace(/^\+?977/, '');
  const city = text(body?.city, 30);
  const address = text(body?.address, 200);
  const payment = text(body?.payment, 10);
  const txnId = payment === 'cod' ? null : text(body?.txnId, 60);

  if (!name || !address) return fail('Enter your name and address.');
  if (!/^9\d{9}$/.test(phone)) return fail('Enter a 10-digit mobile number.');
  if (!AREAS.includes(city)) return fail(`We only deliver to ${AREAS.join(' and ')}.`);
  if (!Object.hasOwn(PAYMENTS, payment)) return fail('Choose a payment method.');
  if (payment !== 'cod' && !txnId) return fail('Enter the transaction ID of your payment.');
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 40) return fail('Your cart is empty.');

  const items = [];
  let custom = 0;
  for (const item of body.items) {
    const qty = Number(item?.qty);
    if (!Object.hasOwn(SIZES, item?.size) || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY)
      return fail('Something in your cart is not valid.');
    let title, image = null;
    if (item.fileKey) {
      const file = form.get(String(item.fileKey));
      if (++custom > MAX_CUSTOM) return fail(`Up to ${MAX_CUSTOM} custom designs per order.`);
      if (!file || typeof file === 'string' || file.size > 1_400_000) return fail('A custom image is missing or too large.');
      image = Buffer.from(await file.arrayBuffer());
      if (image[0] !== 0xff || image[1] !== 0xd8) return fail('Custom images must be pictures.');
      title = 'Custom design';
    } else {
      title = POSTERS.find((p) => p.id === item.id)?.title;
      if (!title) return fail('A poster in your cart is no longer available.');
    }
    items.push({ title, size: item.size, qty, price: SIZES[item.size].price, image });
  }

  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const delivery = nextMonday();

  try {
    const sql = await db();
    const id = await sql.begin(async (tx) => {
      const [order] = await tx`insert into orders (name, phone, city, address, payment, txn_id, total, delivery_date)
        values (${name}, ${phone}, ${city}, ${address}, ${payment}, ${txnId}, ${total}, ${delivery}) returning id`;
      for (const i of items)
        await tx`insert into order_items (order_id, title, size, qty, price, image)
          values (${order.id}, ${i.title}, ${i.size}, ${i.qty}, ${i.price}, ${i.image})`;
      return order.id;
    });
    return Response.json({ id, total, delivery });
  } catch (e) {
    console.error(e);
    return fail('The order could not be saved. Please try again.', 500);
  }
}
