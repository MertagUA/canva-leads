import { useEffect, useRef } from "react";

// Native <dialog>: focus stays inside and Esc works without extra code.
const Modal = ({ title, onClose, small, children }) => {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={small ? "modal modal--small" : "modal"}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal__body">
        <div className="modal__head">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Закрити"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
};

export default Modal;
