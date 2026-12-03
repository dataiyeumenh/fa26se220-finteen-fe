import { useCallback, useState } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";

/** Thông báo nổi đơn giản: notify(msg, ok). */
export function useToast() {
  const [items, setItems] = useState([]);
  const notify = useCallback((text, ok = false) => {
    const id = Math.random();
    setItems((xs) => [...xs, { id, text, ok }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 5000);
  }, []);
  const view = (
    <div className="admin-toast-stack" aria-label="Thông báo quản trị">
      {items.map((t) => (
        <div
          role={t.ok ? "status" : "alert"}
          key={t.id}
          className={`admin-toast admin-toast--stacked ${t.ok ? "success" : "error"}`}
        >
          <span className="admin-toast-icon">{t.ok ? <CheckCircle2 size={19}/> : <CircleAlert size={19}/>}</span>
          <div><strong>{t.ok ? "Thao tác thành công" : "Không thể hoàn tất"}</strong><p>{t.text}</p></div>
          <button type="button" aria-label="Đóng thông báo" onClick={() => setItems((xs) => xs.filter((x) => x.id !== t.id))}><X size={17}/></button>
        </div>
      ))}
    </div>
  );
  return { notify, view };
}
