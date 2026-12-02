import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  RefreshCw,
  X,
  XCircle,
} from "lucide-react";
import QRCode from "qrcode";
import { auth } from "../../api/auth.api";
import { workspaceApi } from "./api/workspaceApi";
import "./workspace.css";
import ConfirmDialog from "../../components/shared/ConfirmDialog";

const POLL_MS = 2500;
const MAX_POLL_ERRORS = 3;
const money = (value) =>
  new Intl.NumberFormat("vi-VN").format(Number(value || 0)) + "đ";

export default function PaymentResult({ payment: initialPayment, onClose }) {
  const [payment, setPayment] = useState({
    ...initialPayment,
    status: initialPayment?.status || "PENDING",
  });
  const [qrImage, setQrImage] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  // "cancel" = nút Hủy giao dịch (đơn thành FAILED, vẫn ở lại màn hình);
  // "close"  = bấm X/đóng khi đơn còn chờ → huỷ đơn rồi mới đóng, không để đơn PENDING treo lại.
  const [confirm, setConfirm] = useState(null);
  const [copied, setCopied] = useState("");
  const [now, setNow] = useState(null);
  const [pollingPaused, setPollingPaused] = useState(false);
  const timer = useRef(null);
  const paymentRef = useRef(payment);
  const inFlight = useRef(false);
  const consecutiveErrors = useRef(0);
  const terminal = payment.status === "PAID" || payment.status === "FAILED";
  const expiresAt = useMemo(
    () => Date.parse(payment.expiresAt || ""),
    [payment.expiresAt],
  );
  const secondsLeft =
    Number.isFinite(expiresAt) && now !== null
      ? Math.max(0, Math.ceil((expiresAt - now) / 1000))
      : null;
  const expired = Number.isFinite(expiresAt) && now !== null && now >= expiresAt;
  const countdown =
    secondsLeft === null
      ? ""
      : `${String(Math.floor(secondsLeft / 3600)).padStart(2, "0")}:${String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;

  useEffect(() => {
    if (!payment.qrCode) return undefined;
    let active = true;
    QRCode.toDataURL(payment.qrCode, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) setQrImage(url);
      })
      .catch(() => {
        if (active)
          setError(
            "Không thể tạo hình QR. Bạn vẫn có thể chuyển khoản bằng thông tin bên dưới.",
          );
      });
    return () => {
      active = false;
    };
  }, [payment.qrCode]);

  const check = useCallback(
    async (manual = false) => {
      if (inFlight.current) return "CHECKING";
      const current = paymentRef.current;
      if (["PAID", "FAILED"].includes(current.status)) return current.status;
      const deadline = Date.parse(current.expiresAt || "");
      if (!manual && Number.isFinite(deadline) && Date.now() >= deadline) {
        setNow(Date.now());
        return "EXPIRED";
      }
      inFlight.current = true;
      // Automatic polling must stay visually quiet. Toggling the manual
      // loading state every 2.5 seconds makes the button text and modal layout
      // jump even though nothing has changed.
      if (manual) setChecking(true);
      try {
        const latest = await workspaceApi.getPayment(initialPayment.orderCode);
        const currentPayment = paymentRef.current;
        const changed = Object.entries(latest || {}).some(
          ([key, value]) => currentPayment[key] !== value,
        );
        if (changed) {
          const next = { ...currentPayment, ...latest };
          paymentRef.current = next;
          setPayment(next);
        }
        consecutiveErrors.current = 0;
        setPollingPaused(false);
        setError("");
        if (latest.status === "PAID") {
          await auth.refresh();
          await auth.ensureEntitlements({ force: true });
        }
        return latest.status;
      } catch (checkError) {
        setError(checkError.message);
        consecutiveErrors.current++;
        if (consecutiveErrors.current >= MAX_POLL_ERRORS) {
          setPollingPaused(true);
          return "PAUSED";
        }
        return "ERROR";
      } finally {
        inFlight.current = false;
        if (manual) setChecking(false);
      }
    },
    [initialPayment.orderCode],
  );

  useEffect(() => {
    if (terminal || expired || pollingPaused || cancelling) return undefined;
    let active = true;
    const poll = async () => {
      const status = await check();
      if (active && !["PAID", "FAILED", "EXPIRED", "PAUSED"].includes(status))
        timer.current = window.setTimeout(poll, POLL_MS);
    };
    timer.current = window.setTimeout(poll, POLL_MS);
    return () => {
      active = false;
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [check, terminal, expired, pollingPaused, cancelling]);

  useEffect(() => {
    if (terminal || expired) return undefined;
    const initialTick = window.setTimeout(() => setNow(Date.now()), 0);
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(initialTick);
      window.clearInterval(id);
    };
  }, [terminal, expired]);

  const copy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1500);
    } catch {
      setError(
        "Không thể sao chép tự động. Vui lòng chọn và sao chép thủ công.",
      );
    }
  };

  const cancel = async () => {
    if (paymentRef.current.status !== "PENDING") return;
    if (inFlight.current) throw new Error("Đang kiểm tra trạng thái thanh toán. Vui lòng chờ rồi thử lại.");
    setCancelling(true);
    setError("");
    try {
      await workspaceApi.cancelPayment(
        payment.orderCode,
        "Người dùng hủy trên màn hình thanh toán",
      );
      const failed = { ...paymentRef.current, status: "FAILED" };
      paymentRef.current = failed;
      setPayment(failed);
    } catch (cancelError) {
      if (cancelError.code === 4006) {
        const status = await check(true);
        if (["PAID", "FAILED"].includes(status)) return;
      }
      throw cancelError;
    } finally {
      setCancelling(false);
    }
  };

  const closeAndCancel = async () => {
    setCancelling(true);
    setError("");
    try {
      await workspaceApi.cancelPayment(
        paymentRef.current.orderCode,
        "Người dùng đóng màn hình thanh toán trên web",
      );
    } catch (cancelError) {
      // 4005/4006: đơn đã mất hoặc không còn chờ (có thể vừa được thanh toán).
      if ([4005, 4006].includes(cancelError.code)) {
        try {
          const latest = await workspaceApi.getPayment(
            paymentRef.current.orderCode,
          );
          if (latest?.status === "PAID") {
            const next = { ...paymentRef.current, ...latest };
            paymentRef.current = next;
            setPayment(next);
            await auth.refresh();
            await auth.ensureEntitlements({ force: true });
            setConfirm(null);
            setCancelling(false);
            return;
          }
        } catch {
          // Đơn không còn truy cập được: không còn gì để huỷ.
        }
      }
      // Lỗi mạng/cổng thanh toán: vẫn cho đóng, đơn treo sẽ tự hết hạn phía máy chủ.
    }
    setCancelling(false);
    onClose();
  };

  /** X/đóng: đơn còn chờ thì hỏi lại rồi huỷ trước khi đóng. */
  const requestClose = () => {
    if (["PAID", "FAILED"].includes(paymentRef.current.status)) {
      onClose();
      return;
    }
    setConfirm("close");
  };

  if (payment.status === "PAID")
    return (
      <section
        className="payment-checkout payment-terminal success"
        role="status"
      >
        <CheckCircle2 />
        <h2>Thanh toán thành công</h2>
        <p>Gói học tập đã được cập nhật vào tài khoản của bạn.</p>
        <button className="ws-btn primary" onClick={onClose}>
          Hoàn tất
        </button>
      </section>
    );
  if (payment.status === "FAILED")
    return (
      <section
        className="payment-checkout payment-terminal failed"
        role="status"
      >
        <XCircle />
        <h2>Giao dịch chưa thành công</h2>
        <p>
          Đơn đã bị hủy, hết hạn hoặc không thể hoàn tất. Bạn có thể đóng cửa sổ
          và tạo đơn mới.
        </p>
        <button className="ws-btn primary" onClick={onClose}>
          Quay lại bảng giá
        </button>
      </section>
    );

  return (
    <section className="payment-checkout" aria-labelledby="payment-title">
      <div className="payment-checkout-head">
        <div>
          <span className="payment-eyebrow">THANH TOÁN FINTEEN</span>
          <h2 id="payment-title">Quét mã để thanh toán</h2>
        </div>
        <button
          className="payment-close"
          onClick={requestClose}
          aria-label="Đóng"
        >
          <X />
        </button>
      </div>
      <p className="payment-hint">
        Dùng ứng dụng ngân hàng quét VietQR. Hệ thống sẽ tự xác nhận sau khi
        nhận được tiền.
      </p>
      <div className="payment-checkout-grid">
        <div className="payment-qr-wrap">
          {qrImage ? (
            <img src={qrImage} alt="Mã VietQR thanh toán" />
          ) : (
            <div className="payment-qr-loading">Đang tạo mã QR…</div>
          )}
          <strong>{money(payment.amount)}</strong>
          {countdown && (
            <span>
              <Clock3 size={15} /> QR còn hiệu lực {countdown}
            </span>
          )}
        </div>
        <div className="payment-bank">
          <h3>Chuyển khoản thủ công</h3>
          {[
            ["Ngân hàng (BIN)", payment.bin],
            ["Số tài khoản", payment.accountNumber],
            ["Chủ tài khoản", payment.accountName],
            ["Nội dung", payment.description],
          ].map(([label, value]) => (
            <div className="payment-bank-row" key={label}>
              <span>{label}</span>
              <strong>{value || "—"}</strong>
              {value && (
                <button
                  onClick={() => void copy(label, value)}
                  aria-label={`Sao chép ${label}`}
                >
                  {copied === label ? <Check /> : <Copy />}
                </button>
              )}
            </div>
          ))}
          <div className="payment-bank-row">
            <span>Mã đơn</span>
            <strong>{payment.orderCode}</strong>
            <button
              onClick={() => void copy("Mã đơn", payment.orderCode)}
              aria-label="Sao chép mã đơn"
            >
              {copied === "Mã đơn" ? <Check /> : <Copy />}
            </button>
          </div>
        </div>
      </div>
      {error && (
        <p className="ws-notice" role="alert">
          {error}
        </p>
      )}
      {(expired || pollingPaused) && (
        <div className="payment-waiting">
          <span>
            {expired
              ? "Mã thanh toán đã hết hạn. Bạn có thể kiểm tra lại trạng thái hoặc tạo đơn mới."
              : "Đã tạm dừng tự động kiểm tra sau nhiều lần lỗi. Bấm Kiểm tra ngay để thử lại."}
          </span>
        </div>
      )}
      <div className="payment-actions">
        <button
          className="ws-btn"
          onClick={() => void check(true)}
          disabled={checking || cancelling}
        >
          <RefreshCw size={16} />
          {checking ? "Đang kiểm tra…" : "Kiểm tra ngay"}
        </button>
        <button
          className="ws-btn danger"
          onClick={() => setConfirm("cancel")}
          disabled={checking || cancelling}
        >
          {cancelling ? "Đang hủy…" : "Hủy giao dịch"}
        </button>
      </div>
      {confirm === "cancel" && (
        <ConfirmDialog
          title="Hủy giao dịch này?"
          description="Mã QR của giao dịch này sẽ không còn dùng để thanh toán. Bạn có thể tạo đơn mới sau khi hủy."
          confirmLabel="Hủy giao dịch"
          cancelLabel="Tiếp tục thanh toán"
          busyLabel="Đang hủy…"
          onClose={() => setConfirm(null)}
          onConfirm={cancel}
        />
      )}
      {confirm === "close" && (
        <ConfirmDialog
          title="Hủy đơn và đóng?"
          description="Đơn đang chờ thanh toán sẽ được hủy. Bạn có chắc muốn rời màn hình này?"
          confirmLabel="Hủy đơn và đóng"
          cancelLabel="Ở lại"
          busyLabel="Đang hủy…"
          onClose={() => setConfirm(null)}
          onConfirm={closeAndCancel}
        />
      )}
    </section>
  );
}
