import { useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useWorkspace } from "./useWorkspace";
import "./role-theme.css";
export function Heading({
  eyebrow = "FINTEEN · ĐỒNG HÀNH MỖI NGÀY",
  title,
  description,
  children,
}) {
  return (
    <div className="ws-heading">
      <div>
        <small>{eyebrow}</small>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}
export function Empty({ children }) {
  return <div className="ws-empty">{children}</div>;
}
export function Notice({ text }) {
  return text ? (
    <p className="ws-notice" role="status">
      {text}
    </p>
  ) : null;
}
export function DataSourceNote({ api = false, children }) {
  return (
    <div className={`ws-source-note ${api ? "api" : "mock"}`} role="note">
      <strong>{api ? "ĐÃ KẾT NỐI API" : "ĐANG PHÁT TRIỂN · DỮ LIỆU MOCK"}</strong>
      <span>{children}</span>
    </div>
  );
}
export function Modal({
  title,
  description,
  onClose,
  children,
  className = "",
}) {
  const { actor } = useWorkspace();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className={`ws-modal ${className}`.trim()}
        data-ws-role={actor?.role || "guest"}
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function ActionForm({
  onSubmit,
  children,
  submit = "Lưu thay đổi",
  submitTone = "primary",
  submitDisabled = false,
  noValidate = false,
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submittingRef = useRef(false);
  return (
    <form
      className="ws-form"
      noValidate={noValidate}
      onSubmit={async (e) => {
        e.preventDefault();
        if (submittingRef.current) return;
        submittingRef.current = true;
        setError("");
        setBusy(true);
        try {
          await onSubmit(new FormData(e.currentTarget));
        } catch (err) {
          setError(err.message);
        } finally {
          submittingRef.current = false;
          setBusy(false);
        }
      }}
    >
      {children}
      <Notice text={error} />
      <button className={`ws-btn ${submitTone}`} disabled={busy || submitDisabled} aria-busy={busy}>
        {busy && <LoaderCircle className="ft-action-spinner" aria-hidden="true" />}
        {busy ? "Đang xử lý…" : submit}
      </button>
    </form>
  );
}
