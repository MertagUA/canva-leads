import { Fragment } from "react";
import {
  formatDate,
  formatMoney,
  getStatus,
  leadTotal,
  plural,
  progress,
  telegramUrl,
} from "../utils/leads";

const COLUMNS = [
  { key: "number", label: "№" },
  { key: "startDate", label: "Початок" },
  { key: "endDate", label: "Закінчення" },
  { key: "tgName", label: "Клієнт" },
  { key: "email", label: "Email" },
  { key: "bank", label: "Банк" },
  { key: "price", label: "Сплачено", numeric: true },
  { key: "state", label: "Статус" },
];

const LeadTable = ({
  leads,
  sort,
  deleted,
  onSort,
  onEdit,
  onRenew,
  onDelete,
  onRestore,
  onCopy,
}) => (
  <div className="table-wrap">
    <table className="leads">
      <thead>
        <tr>
          {COLUMNS.map(({ key, label, numeric }) => {
            const active = sort.key === key;
            const direction = sort.asc ? "ascending" : "descending";
            return (
              <th
                key={key}
                className={numeric ? "num" : undefined}
                aria-sort={active ? direction : undefined}
              >
                <button type="button" onClick={() => onSort(key)}>
                  {label}
                  <span className="sort" aria-hidden="true">
                    {active ? (sort.asc ? "↑" : "↓") : "↕"}
                  </span>
                </button>
              </th>
            );
          })}
          <th>
            <span className="sr-only">Дії</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {leads.map((lead) => {
          const status = deleted
            ? {
                tone: "off",
                label: `Видалено ${formatDate(lead.deletedAt.slice(0, 10))}`,
              }
            : getStatus(lead);
          const url = telegramUrl(lead.nickname);
          return (
            <tr
              key={lead._id}
              className={deleted ? "row-deleted" : undefined}
              onClick={(e) => {
                if (deleted) return;
                // Links and buttons in the row do their own job, and
                // selecting text to copy shouldn't open the form.
                if (e.target.closest("a, button")) return;
                if (window.getSelection().toString()) return;
                onEdit(lead);
              }}
            >
              <td className="cell-number">{lead.number}</td>
              <td data-label="Початок">
                <span>
                  {formatDate(lead.startDate)}
                  <small>{lead.duration} міс</small>
                </span>
              </td>
              <td data-label="Закінчення">
                <span>
                  {formatDate(lead.endDate)}
                  {lead.state && !deleted && (
                    <span className={`period period--${status.tone}`}>
                      <span style={{ width: `${progress(lead)}%` }} />
                    </span>
                  )}
                </span>
              </td>
              <td className="cell-client">
                {deleted ? (
                  <span className="client-name">{lead.tgName}</span>
                ) : (
                  <button
                    type="button"
                    className="client-name"
                    onClick={() => onEdit(lead)}
                  >
                    {lead.tgName}
                  </button>
                )}
                {url ? (
                  <a href={url} target="_blank" rel="noreferrer">
                    {lead.nickname}
                  </a>
                ) : (
                  <span className="muted">{lead.nickname}</span>
                )}
              </td>
              <td className="cell-email" data-label="Email">
                <button
                  type="button"
                  className="copy"
                  title="Скопіювати email"
                  onClick={() => onCopy(lead.email)}
                >
                  {/* A long email may wrap, but only before the "@" */}
                  {lead.email.split(/(?=@)/).map((part, i) => (
                    <Fragment key={i}>
                      {i > 0 && <wbr />}
                      {part}
                    </Fragment>
                  ))}
                </button>
              </td>
              <td data-label="Банк">{lead.bank}</td>
              <td className="num" data-label="Сплачено">
                <span title={lead.price.join(" + ")}>
                  {formatMoney(leadTotal(lead))}
                  <small>
                    {lead.price.length}{" "}
                    {plural(lead.price.length, "платіж", "платежі", "платежів")}
                  </small>
                </span>
              </td>
              <td className="cell-status">
                <span className={`badge badge--${status.tone}`}>
                  {status.label}
                </span>
              </td>
              <td className="cell-actions">
                {deleted ? (
                  <button
                    type="button"
                    className="btn btn--small"
                    onClick={() => onRestore(lead)}
                  >
                    Повернути
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn--small"
                      onClick={() => onRenew(lead)}
                    >
                      Продовжити
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      aria-label={`Видалити ліда №${lead.number}`}
                      title="Видалити"
                      onClick={() => onDelete(lead)}
                    >
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path
                          d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

export default LeadTable;
