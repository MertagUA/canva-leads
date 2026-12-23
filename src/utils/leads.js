const DAY = 24 * 60 * 60 * 1000;
export const SOON_DAYS = 3;

const pad = (n) => String(n).padStart(2, "0");

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

// Same rule every stored lead was saved with: 31 Aug + 6 months rolls over
// into March instead of stopping at the end of February.
export const calculateEndDate = (startDate, months) => {
  const d = new Date(`${startDate}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + Number(months));
  return d.toISOString().slice(0, 10);
};

export const daysLeft = (endDate) =>
  Math.round(
    (Date.parse(`${endDate}T00:00:00Z`) -
      Date.parse(`${todayISO()}T00:00:00Z`)) /
      DAY
  );

// How much of the paid period has passed, 0-100.
export const progress = ({ startDate, endDate }) => {
  const start = Date.parse(startDate);
  const total = Date.parse(endDate) - start;
  if (!(total > 0)) return 100;
  const passed = Date.parse(todayISO()) - start;
  return Math.round(Math.min(1, Math.max(0, passed / total)) * 100);
};

export const formatDate = (iso) =>
  isValidDate(iso) ? iso.split("-").reverse().join(".") : iso;

export const formatMoney = (n) => `${n.toLocaleString("uk-UA")} грн`;

export const leadTotal = (lead) =>
  lead.price.reduce((sum, p) => sum + (Number(p) || 0), 0);

export const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
};

const days = (n) => `${n} ${plural(n, "день", "дні", "днів")}`;

export const getStatus = (lead) => {
  if (!lead.state) return { tone: "off", label: "Відписався" };
  const left = daysLeft(lead.endDate);
  if (left < 0) return { tone: "danger", label: `Прострочено ${days(-left)}` };
  if (left === 0) return { tone: "danger", label: "Закінчується сьогодні" };
  if (left === 1) return { tone: "danger", label: "Закінчується завтра" };
  if (left <= SOON_DAYS) return { tone: "warn", label: `Ще ${days(left)}` };
  return { tone: "ok", label: "Активний" };
};

export const needsAttention = (lead) =>
  lead.state && daysLeft(lead.endDate) <= SOON_DAYS;

// Not `length + 1`: after a deletion that would repeat an existing number.
export const nextNumber = (leads) =>
  leads.reduce((max, l) => Math.max(max, Number(l.number) || 0), 0) + 1;

export const telegramUrl = (nickname) => {
  const match = /^@(\w{4,32})$/.exec(nickname.trim());
  return match ? `https://t.me/${match[1]}` : null;
};
