import { useState } from "react";
import Modal from "./Modal";
import { formatDate } from "../utils/leads";

const DeleteDialog = ({ lead, onClose, onConfirm }) => {
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    await onConfirm(lead);
    setBusy(false);
  };

  return (
    <Modal small title="Ви точно впевнені?" onClose={() => !busy && onClose()}>
      <p className="delete-question">Видалити цього ліда?</p>
      <div className="delete-info">
        <strong>
          №{lead.number} · {lead.tgName}
        </strong>
        <span>{lead.nickname}</span>
        <span>{lead.email}</span>
        <span>
          {formatDate(lead.startDate)} – {formatDate(lead.endDate)}
        </span>
      </div>
      <p className="hint">
        Лід зникне зі списку, сум і Excel. Повернути його можна у вкладці
        «Видалені». Якщо людина просто відписалась, краще змінити статус.
      </p>
      <div className="modal__actions">
        <button type="button" className="btn" onClick={onClose} disabled={busy}>
          Скасувати
        </button>
        <button
          type="button"
          className="btn btn--danger"
          onClick={confirm}
          disabled={busy}
        >
          {busy ? "Видаляю…" : "Так, видалити"}
        </button>
      </div>
    </Modal>
  );
};

export default DeleteDialog;
