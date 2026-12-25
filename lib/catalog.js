// Edit this file to change posters, prices or delivery areas.
export const SIZES = {
  A4: { label: 'A4', price: 40 },
  A6: { label: 'A6 (¼ of A4)', price: 20 },
};
export const AREAS = ['Dhulikhel', 'Bhaktapur'];
export const PAYMENTS = { cod: 'Cash on delivery', esewa: 'eSewa', khalti: 'Khalti' };
export const MAX_QTY = 50;
export const MAX_CUSTOM = 3;

const p = (id, title, category) => ({ id, title, category, image: `/posters/${id}.jpg` });
export const POSTERS = [
  p('no-enemies', 'I Have No Enemies', 'Anime'),
  p('vinland-saga', 'Vinland Saga', 'Anime'),
  p('attack-on-titan', 'Attack on Titan', 'Anime'),
  p('death-note', 'Death Note', 'Anime'),
  p('steins-gate', 'Steins;Gate', 'Anime'),
  p('baki', 'Baki Hanma', 'Anime'),
  p('mustang-1969', '1969 Mustang', 'Cars'),
  p('porsche-911', 'Porsche 911', 'Cars'),
  p('hanuman', 'Hanuman', 'Mythology'),
  p('divine-one', 'The Divine One', 'Mythology'),
  p('karna', 'Karna', 'Mythology'),
  p('nikola-tesla', 'Nikola Tesla', 'People'),
  p('einstein', 'Albert Einstein', 'People'),
  p('da-vinci', 'Leonardo da Vinci', 'People'),
  p('ronaldo', 'Cristiano Ronaldo', 'People'),
  p('aircraft-blueprint', 'Aircraft Blueprint', 'Art & Science'),
  p('rocket-equations', 'Rocket Equations', 'Art & Science'),
  p('tulip', 'Tulip', 'Art & Science'),
];

// Next Monday in Nepal time, as YYYY-MM-DD. An order placed on a Monday goes the following week.
export function nextMonday(now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(now);
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7));
  return d.toISOString().slice(0, 10);
}
export const prettyDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
