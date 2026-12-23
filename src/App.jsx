import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, NavLink, useLocation } from "react-router-dom";
import {
  createLeads,
  deleteLead,
  getAllLeads,
  getDeletedLeads,
  restoreLead,
  updateLeads,
} from "./services/axios";
import DownloadButton from "./Download/Download";
import DeleteDialog from "./components/DeleteDialog";
import LeadForm from "./components/LeadForm";
import LeadTable from "./components/LeadTable";
import Toast from "./components/Toast";
import { formatMoney, leadTotal, needsAttention, nextNumber } from "./utils/leads";

const VIEWS = [
  { path: "/", label: "Усі", filter: () => true },
  { path: "/active", label: "Активні", filter: (l) => l.state },
  { path: "/expiring", label: "Закінчуються", filter: needsAttention },
  { path: "/inactive", label: "Відписались", filter: (l) => !l.state },
  { path: "/deleted", label: "Видалені", deleted: true },
];

const compare = (a, b, key) => {
  if (key === "price") return leadTotal(a) - leadTotal(b);
  if (key === "number" || key === "state") return Number(a[key]) - Number(b[key]);
  return String(a[key]).localeCompare(String(b[key]), "uk");
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function App() {
  const { pathname } = useLocation();
  const [leads, setLeads] = useState([]);
  // null: the server has no list of deleted leads yet
  const [deleted, setDeleted] = useState(null);
  const [status, setStatus] = useState("loading");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: "number", asc: false });
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    const [data, removed] = await Promise.all([
      getAllLeads(),
      getDeletedLeads().catch(() => null),
    ]);
    setLeads(data);
    setDeleted(removed);
    setStatus("ready");
    return data;
  }, []);

  const firstLoad = useCallback(() => {
    setStatus("loading");
    load().catch(() => setStatus("error"));
  }, [load]);

  useEffect(firstLoad, [firstLoad]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), toast.undo ? 10000 : 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (text, options) => setToast({ text, ...options });
  const fail = (text) => notify(text, { error: true });

  const path = pathname.replace(/\/+$/, "") || "/";
  const view = VIEWS.find((v) => v.path === path);

  const inView = useMemo(() => {
    if (!view) return [];
    return view.deleted ? deleted ?? [] : leads.filter(view.filter);
  }, [leads, deleted, view]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const found = q
      ? inView.filter((l) =>
          [l.number, l.tgName, l.nickname, l.email, l.bank].some((v) =>
            String(v).toLowerCase().includes(q)
          )
        )
      : [...inView];
    const sign = sort.asc ? 1 : -1;
    return found.sort((a, b) => sign * compare(a, b, sort.key));
  }, [inView, query, sort]);

  const banks = useMemo(() => {
    const names = new Map();
    leads.forEach(({ bank }) => {
      const name = bank.trim();
      if (!names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
    });
    return [...names.values()].sort((a, b) => a.localeCompare(b, "uk"));
  }, [leads]);

  if (!view) return <Navigate to="/" replace />;

  const save = async (payload, lead) => {
    try {
      if (lead) {
        await updateLeads(lead._id, payload);
        setLeads((prev) =>
          prev.map((l) => (l._id === lead._id ? { ...l, ...payload } : l))
        );
      } else {
        // Fresh list, so the number is free even if someone else added a lead.
        // Deleted leads keep their numbers in case they are restored.
        const [current, removed] = await Promise.all([
          getAllLeads(),
          getDeletedLeads().catch(() => []),
        ]);
        const number = nextNumber([...current, ...removed]);
        const created = await createLeads({ ...payload, number });
        // The server answers before the write is finished: show the lead now
        // and check below that it was really stored.
        setLeads((prev) => [...prev, created]);
        setForm(null);
        notify(`Ліда №${number} додано`);
        await wait(1000);
        const stored = await load().catch(() => null);
        if (stored && !stored.some((l) => l._id === created._id))
          fail(`Ліда №${number} не збережено на сервері. Додайте ще раз.`);
        return;
      }
      setForm(null);
      notify("Зміни збережено");
    } catch {
      fail("Не вдалося зберегти. Форма залишилась відкритою, спробуйте ще раз.");
    }
  };

  const restore = async (lead) => {
    try {
      await restoreLead(lead._id);
      const stored = await load();
      if (stored.some((l) => l._id === lead._id))
        notify(`Ліда №${lead.number} повернуто`);
      else fail(`Не вдалося повернути ліда №${lead.number}`);
    } catch {
      fail(`Не вдалося повернути ліда №${lead.number}`);
    }
  };

  const remove = async (lead) => {
    try {
      await deleteLead(lead._id);
      setLeads((prev) => prev.filter((l) => l._id !== lead._id));
      notify(`Ліда №${lead.number} видалено`, { undo: () => restore(lead) });
      load().catch(() => {});
    } catch (error) {
      fail(
        error.response?.status === 404
          ? "Сервер ще не підтримує видалення. Дані не змінено."
          : "Не вдалося видалити. Перевірте зв’язок і спробуйте ще раз."
      );
    }
    setToDelete(null);
  };

  const askDelete = (lead) => {
    setForm(null);
    setToDelete(lead);
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      notify("Email скопійовано");
    } catch {
      fail("Не вдалося скопіювати");
    }
  };

  const changeSort = (key) =>
    setSort((prev) => ({ key, asc: prev.key === key ? !prev.asc : true }));

  const ready = status === "ready";
  let emptyText = "Тут поки порожньо.";
  if (view.deleted && !deleted)
    emptyText = "Не вдалося отримати видалених лідів із сервера.";
  else if (query) emptyText = "Нічого не знайдено.";
  const attention = leads.filter(needsAttention).length;
  const sum = visible.reduce((acc, l) => acc + leadTotal(l), 0);

  return (
    <>
      <header className="topbar">
        <div className="topbar__inner">
          <h1>Canva tracker</h1>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setForm({})}
            disabled={!ready}
          >
            + Додати ліда
          </button>
        </div>
      </header>

      <section className="overview" aria-label="Підсумок списку">
        <dl className="overview__inner">
          <div>
            <dt>{view.label === "Усі" ? "Усього лідів" : view.label}</dt>
            <dd>{ready ? visible.length : "–"}</dd>
          </div>
          <div>
            <dt>Сплачено</dt>
            <dd>{ready ? formatMoney(sum) : "–"}</dd>
          </div>
          {attention > 0 && path !== "/expiring" && (
            <div>
              <dt>Потребують уваги</dt>
              <dd>
                <Link to="/expiring">{attention}</Link>
              </dd>
            </div>
          )}
        </dl>
      </section>

      <main className="page">
        <nav className="tabs" aria-label="Фільтр лідів">
          {VIEWS.map(({ path: to, label, filter, deleted: isDeleted }) => (
            <NavLink key={to} to={to} end className="tab">
              {label}
              {ready && (!isDeleted || deleted) && (
                <span className="tab__count">
                  {isDeleted ? deleted.length : leads.filter(filter).length}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="toolbar">
          <input
            type="search"
            className="search"
            aria-label="Пошук"
            placeholder="Пошук: ім’я, нік, email, банк"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {!view.deleted && (
            <DownloadButton
              onlyActive={path === "/active"}
              onError={() => fail("Не вдалося завантажити Excel")}
            />
          )}
        </div>

        {status === "loading" && <p className="empty">Завантажую лідів…</p>}
        {status === "error" && (
          <div className="empty">
            <p>Не вдалося завантажити лідів.</p>
            <button type="button" className="btn" onClick={firstLoad}>
              Спробувати ще раз
            </button>
          </div>
        )}
        {ready && !visible.length && (
          <div className="empty">
            <p>{emptyText}</p>
            {query && (
              <button type="button" className="btn" onClick={() => setQuery("")}>
                Очистити пошук
              </button>
            )}
          </div>
        )}
        {ready && visible.length > 0 && (
          <LeadTable
            leads={visible}
            sort={sort}
            deleted={view.deleted}
            onSort={changeSort}
            onEdit={(lead) => setForm({ lead })}
            onRenew={(lead) => setForm({ lead, renew: true })}
            onDelete={askDelete}
            onRestore={restore}
            onCopy={copy}
          />
        )}
      </main>

      {form && (
        <LeadForm
          lead={form.lead}
          renew={form.renew}
          banks={banks}
          onClose={() => setForm(null)}
          onSave={save}
          onDelete={askDelete}
        />
      )}
      {toDelete && (
        <DeleteDialog
          lead={toDelete}
          onClose={() => setToDelete(null)}
          onConfirm={remove}
        />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}

export default App;
