import { useState } from "react";
import Modal from "./Modal";
import {
  calculateEndDate,
  formatDate,
  formatMoney,
  isValidDate,
  todayISO,
} from "../utils/leads";

const DURATIONS = ["1", "3", "6"];

const toForm = (lead) => ({
  startDate: lead?.startDate ?? todayISO(),
  duration: String(lead?.duration ?? 6),
  nickname: lead?.nickname ?? "",
  tgName: lead?.tgName ?? "",
  email: lead?.email ?? "",
  bank: lead?.bank ?? "",
  price: lead ? lead.price.map(String) : [""],
  state: lead?.state ?? true,
});

const isWhole = (value) => /^\d+$/.test(value);

const validate = (form) => {
  const errors = {};
  if (!isValidDate(form.startDate)) errors.startDate = "Вкажіть дату";
  if (!DURATIONS.includes(form.duration))
    errors.duration = "Оберіть 1, 3 або 6 місяців";
  if (!form.nickname.trim()) errors.nickname = "Вкажіть нік або «-»";
  if (!form.tgName.trim()) errors.tgName = "Вкажіть ім’я";
  if (!form.email.trim()) errors.email = "Вкажіть email";
  if (!form.bank.trim()) errors.bank = "Вкажіть банк";
  if (!form.price.length) errors.price = "Додайте хоча б один платіж";
  else if (!form.price.every((p) => isWhole(p.trim())))
    errors.price = "Кожен платіж має бути цілим числом";
  return errors;
};

const toLead = (form) => ({
  startDate: form.startDate,
  endDate: calculateEndDate(form.startDate, form.duration),
  duration: Number(form.duration),
  nickname: form.nickname.trim(),
  tgName: form.tgName.trim(),
  email: form.email.trim(),
  bank: form.bank.trim(),
  price: form.price.map(Number),
  state: form.state,
});

// Only what the user changed goes to the server, so untouched fields of an
// existing lead can't be overwritten.
const getChanges = (initial, form) => {
  const next = toLead(form);
  const changes = {};
  for (const key of Object.keys(initial)) {
    if (JSON.stringify(initial[key]) !== JSON.stringify(form[key]))
      changes[key] = next[key];
  }
  if ("startDate" in changes || "duration" in changes)
    changes.endDate = next.endDate;
  return changes;
};

const Field = ({ label, error, children }) => (
  <label className={error ? "field field--error" : "field"}>
    <span className="field__label">{label}</span>
    {children}
    {error && <span className="field__error">{error}</span>}
  </label>
);

const LeadForm = ({ lead, renew, banks, onClose, onSave, onDelete }) => {
  const [initial] = useState(() => toForm(lead));
  // An active lead continues from the end date; one who left starts today.
  const renewed = (form) => ({
    ...form,
    startDate:
      lead.state || lead.endDate > todayISO() ? lead.endDate : todayISO(),
    price: [...form.price, form.price[form.price.length - 1] ?? ""],
    state: true,
  });
  const [form, setForm] = useState(() => (renew ? renewed(initial) : initial));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const errors = submitted ? validate(form) : {};
  const dirty = JSON.stringify(initial) !== JSON.stringify(form);
  const total = form.price.reduce((sum, p) => sum + (Number(p) || 0), 0);
  const canCalculate =
    isValidDate(form.startDate) && DURATIONS.includes(form.duration);

  const set = (key) => (e) => {
    const { value } = e.target;
    setForm((prev) => ({ ...prev, [key]: value }));
  };
  const setPrices = (update) =>
    setForm((prev) => ({ ...prev, price: update(prev.price) }));

  const close = () => {
    if (saving) return;
    if (dirty && !window.confirm("Закрити без збереження змін?")) return;
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSubmitted(true);
    if (Object.keys(validate(form)).length) return;
    const payload = lead ? getChanges(initial, form) : toLead(form);
    if (!Object.keys(payload).length) {
      onClose();
      return;
    }
    setSaving(true);
    await onSave(payload, lead);
    setSaving(false);
  };

  let title = "Новий лід";
  if (lead) title = `${renew ? "Продовження" : "Лід"} №${lead.number}`;

  return (
    <Modal title={title} onClose={close}>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Ім’я в Telegram" error={errors.tgName}>
            <input
              value={form.tgName}
              onChange={set("tgName")}
              placeholder="Slava"
              autoFocus={!lead}
            />
          </Field>
          <Field label="Нік в Telegram" error={errors.nickname}>
            <input
              value={form.nickname}
              onChange={set("nickname")}
              placeholder="@nick"
              autoCapitalize="none"
            />
          </Field>
          <Field label="Email" error={errors.email}>
            <input
              type="email"
              value={form.email}
              onChange={set("email")}
              placeholder="name@mail.com"
            />
          </Field>
          <Field label="Банк" error={errors.bank}>
            <input
              value={form.bank}
              onChange={set("bank")}
              list="banks"
              placeholder="Монобанк"
            />
            <datalist id="banks">
              {banks.map((bank) => (
                <option key={bank} value={bank} />
              ))}
            </datalist>
          </Field>
          <Field label="Початок підписки" error={errors.startDate}>
            <input
              type="date"
              value={form.startDate}
              onChange={set("startDate")}
            />
          </Field>
          <div className="field" role="group" aria-labelledby="duration-label">
            <span className="field__label" id="duration-label">
              Тривалість
            </span>
            <div className="segments">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={form.duration === d}
                  onClick={() => setForm((prev) => ({ ...prev, duration: d }))}
                >
                  {d} міс
                </button>
              ))}
            </div>
            {errors.duration && (
              <span className="field__error">{errors.duration}</span>
            )}
          </div>
        </div>

        <p className="end-date">
          Підписка закінчиться{" "}
          <strong>
            {canCalculate
              ? formatDate(calculateEndDate(form.startDate, form.duration))
              : "—"}
          </strong>
        </p>

        <fieldset className="payments">
          <legend>Платежі, грн</legend>
          <div className="payments__list">
            {form.price.map((value, index) => (
              <span className="payment" key={index}>
                <input
                  inputMode="numeric"
                  aria-label={`Платіж ${index + 1}`}
                  value={value}
                  placeholder="600"
                  onChange={(e) => {
                    const { value: next } = e.target;
                    setPrices((list) =>
                      list.map((p, i) => (i === index ? next : p))
                    );
                  }}
                />
                {form.price.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Прибрати платіж ${index + 1}`}
                    onClick={() =>
                      setPrices((list) => list.filter((_, i) => i !== index))
                    }
                  >
                    ✕
                  </button>
                )}
              </span>
            ))}
            <button
              type="button"
              className="btn btn--dashed"
              onClick={() => setPrices((list) => [...list, ""])}
            >
              + Платіж
            </button>
          </div>
          {errors.price && <p className="field__error">{errors.price}</p>}
          <p className="hint">Разом {formatMoney(total)}</p>
        </fieldset>

        {lead && (
          <label className="switch">
            <input
              type="checkbox"
              role="switch"
              checked={form.state}
              onChange={(e) => {
                const { checked } = e.target;
                setForm((prev) => ({ ...prev, state: checked }));
              }}
            />
            <span className="switch__track" />
            {form.state ? "Підписаний" : "Відписався"}
          </label>
        )}

        <div className="modal__actions">
          {lead && !renew && (
            <button
              type="button"
              className="btn btn--danger-text"
              onClick={() => onDelete(lead)}
              disabled={saving}
            >
              Видалити
            </button>
          )}
          <button type="button" className="btn" onClick={close}>
            Скасувати
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? "Зберігаю…" : "Зберегти"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default LeadForm;
