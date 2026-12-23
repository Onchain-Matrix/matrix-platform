"use client";

type Props = {
  title: string;
  details: string[];
  onConfirm: () => void;
  onClose: () => void;
  isPending?: boolean;
};

export default function ConfirmModal({ title, details, onConfirm, onClose, isPending }: Props) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          {details.map((d, i) => (
            <p key={i} style={{ margin: "8px 0", fontSize: 14 }}>{d}</p>
          ))}
          <div className="modal-actions" style={{ marginTop: 20 }}>
            <button onClick={onClose} style={{ padding: "8px 16px", marginRight: 8, background: "#333", color: "#fff", border: "none", borderRadius: 6 }}>
              Cancel
            </button>
            <button onClick={onConfirm} disabled={isPending} style={{ padding: "8px 16px", background: "#4ade80", color: "#000", border: "none", borderRadius: 6, fontWeight: 600 }}>
              {isPending ? "Confirming…" : "Confirm"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
