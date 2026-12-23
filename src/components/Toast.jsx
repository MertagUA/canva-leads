import { useEffect, useRef } from "react";

// A popover, so a message is visible above an open <dialog> as well.
const Toast = ({ toast, onClose }) => {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node.showPopover) return;
    if (node.matches(":popover-open")) node.hidePopover();
    if (toast) node.showPopover();
  }, [toast]);

  return (
    <div
      ref={(node) => {
        ref.current = node;
        node?.setAttribute("popover", "manual");
      }}
      className={toast?.error ? "toast toast--error" : "toast"}
      role="status"
    >
      {toast && (
        <>
          <span>{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                onClose();
                toast.undo();
              }}
            >
              Повернути
            </button>
          )}
          <button type="button" aria-label="Закрити" onClick={onClose}>
            ✕
          </button>
        </>
      )}
    </div>
  );
};

export default Toast;
