import { useEffect, useRef, useState } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";

export default function AdminToast({ message, type = "success", onClose, duration = 5000 }) {
  const [visible, setVisible] = useState(Boolean(message));
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!message) return undefined;
    const timer = window.setTimeout(() => {
      setVisible(false);
      onCloseRef.current?.();
    }, duration);
    return () => window.clearTimeout(timer);
  }, [message, duration]);

  if (!message || !visible) return null;
  const success = type !== "error";
  const close = () => {
    setVisible(false);
    onCloseRef.current?.();
  };

  return <div className={`admin-toast ${success ? "success" : "error"}`} role={success ? "status" : "alert"} aria-live={success ? "polite" : "assertive"}>
    <span className="admin-toast-icon">{success ? <CheckCircle2 size={19}/> : <CircleAlert size={19}/>}</span>
    <div><strong>{success ? "Thao tác thành công" : "Không thể hoàn tất"}</strong><p>{message}</p></div>
    <button type="button" aria-label="Đóng thông báo" onClick={close}><X size={17}/></button>
  </div>;
}
