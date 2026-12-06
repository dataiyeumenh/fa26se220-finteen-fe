import { useAutoRefresh } from '../../hooks/useAutoRefresh.js';
import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Boxes, Minus, PackageCheck, Plus, RefreshCw, WalletCards } from "lucide-react";
import { useWorkspace } from "./useWorkspace";
import { Heading, Empty } from "./ui";
import AccountSettings from "../auth/AccountSettings";
import { auth } from "../../api/auth.api";
import { workspaceApi } from "./api/workspaceApi";
import { PageLoader } from "../../components/feedback/LoadingState";
import { PLAN_NAME } from "./entitlements";

const PaymentResult = lazy(() => import("./PaymentResult"));

const money = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
const packCount = (value) => Math.min(1000, Math.max(1, Math.floor(Number(value) || 1)));
const PLAN_COPY = {
  PARENT: {
    name: "Gói Gia đình",
    description: "Đồng hành cùng con và theo dõi hành trình học tài chính.",
    benefits: [
      "Tối đa 4 hồ sơ trẻ",
      "Đầy đủ 8 chương học",
      "Theo dõi tiến độ học tập",
    ],
  },
  TEACHER: {
    name: "Gói Giáo viên",
    description: "Tổ chức lớp học và quản lý hành trình của học sinh.",
    benefits: [
      "Tối đa 40 học sinh",
      "Quản lý lớp và bài kiểm tra",
      "Báo cáo kết quả học tập",
    ],
  },
};
const quotaBelongsToRole = (quota, role) => {
  const context = String(quota?.context || "").toUpperCase();
  const plan = String(quota?.plan || quota?.kind || "").toUpperCase();
  if (role === "teacher") return context === "CLASS" || plan === "TEACHER";
  if (role === "parent") return context === "FAMILY" || plan === "PARENT";
  return true;
};
const PAYMENT_STATUS = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Không thành công",
};
const paymentDateTime = (value) =>
  value
    ? new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(new Date(value))
    : "—";

export function Overview() {
  const { actor } = useWorkspace();
  return (
    <>
      <Heading
        title={`Chào ${actor.name}!`}
        description="Khám phá FinTeen và bắt đầu hành trình học tài chính."
      />
      <section className="ws-overview-hero">
        <div>
          <span className="ws-overview-kicker">BẮT ĐẦU VỚI FINTEEN</span>
          <h2>Trải nghiệm hành trình tài chính đầu tiên</h2>
          <p>
            Chơi thử nội dung miễn phí hoặc chọn gói phù hợp để tạo hồ sơ cho
            trẻ.
          </p>
          <div className="ws-actions">
            <Link className="ws-btn primary" to="/dashboard/demo">
              Chơi thử
            </Link>
            <Link className="ws-btn" to="/dashboard/plans">
              Xem các gói
            </Link>
          </div>
        </div>
        <BookOpen />
      </section>
    </>
  );
}

export function Plans() {
  const { actor } = useWorkspace();
  const paymentStorageKey = `finteen:payment:active:${actor.id}`;
  const [plans, setPlans] = useState([]);
  const [quotas, setQuotas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [buying, setBuying] = useState("");
  const [addonPacks, setAddonPacks] = useState({});
  const [payment, setPayment] = useState(null);
  const [payments, setPayments] = useState([]);
  const [paymentPage, setPaymentPage] = useState(0);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [hasMorePayments, setHasMorePayments] = useState(false);
  const workspacePlanKind = { parent: "PARENT", teacher: "TEACHER" }[actor.role];
  const visiblePlans = plans.filter((plan) => !workspacePlanKind || String(plan.kind).toUpperCase() === workspacePlanKind);
  const ownedPlanRows = visiblePlans.filter((plan) => actor.plans.includes(String(plan.kind).toLowerCase()));
  const availablePlanRows = visiblePlans.filter((plan) => !actor.plans.includes(String(plan.kind).toLowerCase()));
  const addonPlans = ownedPlanRows.filter((plan) => plan.addonPrice != null);
  const visibleQuotas = quotas.filter((quota) => quotaBelongsToRole(quota, actor.role));
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [planRows, quotaRows] = await Promise.all([
        workspaceApi.listPlans(),
        workspaceApi.getQuota(),
      ]);
      setPlans(planRows || []);
      setQuotas(Array.isArray(quotaRows) ? quotaRows : quotaRows?.items || quotaRows?.quotas || []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };
  const loadPayments = async (page = 0, append = false) => {
    setPaymentsLoading(true);
    try {
      const result = await workspaceApi.listPayments({ page, size: 10 });
      const rows = Array.isArray(result)
        ? result
        : Array.isArray(result?.content)
          ? result.content
          : [];
      setPayments((current) => (append ? [...current, ...rows] : rows));
      setPaymentPage(page);
      setHasMorePayments(rows.length === 10);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setPaymentsLoading(false);
    }
  };
  // Public plan prices are loaded independently from the account's owned entitlements.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    void loadPayments();
    void auth.ensureEntitlements().catch(() => {});
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(paymentStorageKey) || "null"); } catch { /* Ignore invalid saved checkout data. */ }
    if (saved?.orderCode) {
      workspaceApi.getPayment(saved.orderCode)
        .then((latest) => {
          if (latest?.status === "PENDING" && latest.qrCode) setPayment(latest);
          else sessionStorage.removeItem(paymentStorageKey);
        })
        .catch(() => sessionStorage.removeItem(paymentStorageKey));
    }
  }, [paymentStorageKey]);
  useAutoRefresh(async ({ isCurrent }) => {
    const [planRows, quotaRows, historyPages] = await Promise.all([
      workspaceApi.listPlans(), workspaceApi.getQuota(),
      Promise.all(Array.from({ length: paymentPage + 1 }, (_, page) => workspaceApi.listPayments({ page, size: 10 }))),
    ]);
    if (!isCurrent()) return;
    setPlans(planRows || []);
    setQuotas(Array.isArray(quotaRows) ? quotaRows : quotaRows?.items || quotaRows?.quotas || []);
    const history = historyPages.flatMap(result => Array.isArray(result) ? result : result?.content || []);
    setPayments(history);
    const last = historyPages.at(-1);
    setHasMorePayments((Array.isArray(last) ? last : last?.content || []).length === 10);
  }, { enabled: !loading && !paymentsLoading && !buying && !payment, scope: paymentStorageKey });
  const buy = async (kind, addon = false, packs = 1) => {
    const normalizedPacks = packCount(packs);
    setBuying(kind);
    setError("");
    try {
      const created = addon
        ? await workspaceApi.createAddonPayment(kind, normalizedPacks)
        : await workspaceApi.createPayment(kind);
      setPayment(created);
      try { sessionStorage.setItem(paymentStorageKey, JSON.stringify(created)); } catch { /* QR remains visible in memory. */ }
      setBuying("");
    } catch (buyError) {
      setError(buyError.message);
      setBuying("");
    }
  };
  return (
    <>
      <Heading
        title="Gói và sức chứa"
        description="Mua gói nền tảng một lần để mở quyền sử dụng. Khi cần thêm người học, mua pack để tăng số slot."
      >
        <button
          className="ws-btn"
          onClick={() => {
            void load();
            void loadPayments();
          }}
          disabled={loading || paymentsLoading}
        >
          <RefreshCw size={16} /> Làm mới
        </button>
      </Heading>
      {visibleQuotas.length > 0 && (
        <section className="ws-card ws-slot-wallet-section">
          <div className="ws-slot-wallet-heading">
            <div><span className="ws-slot-wallet-icon"><WalletCards /></span><div><h2>{actor.role === "parent" ? "Ví slot gia đình" : "Ví slot giáo viên"}</h2><p>{actor.role === "parent" ? "Mỗi hồ sơ con sử dụng 1 slot trong gói Gia đình." : "Quản lý số chỗ có thể cấp cho học sinh và lớp học."}</p></div></div>
            <span className="ws-pill">Sử dụng vĩnh viễn</span>
          </div>
          <div className="ws-slot-wallet-list">
            {visibleQuotas.map((quota) => actor.role === "parent" ? (
              <article className="ws-family-capacity" key={quota.context || quota.plan}>
                <div className="ws-family-capacity-available">
                  <span>Có thể tạo thêm</span>
                  <strong>{quota.free ?? "—"}<small>hồ sơ con</small></strong>
                  <p>{quota.free == null ? "Chưa có dữ liệu slot khả dụng." : Number(quota.free) > 0 ? "Bạn có thể tạo hồ sơ mới tại mục Các con." : "Đã hết slot khả dụng. Mua thêm slot bên dưới để tạo hồ sơ mới."}</p>
                </div>
                <div className="ws-family-capacity-details">
                  <dl>
                    <div><dt>Slot đã mua</dt><dd>{quota.limit ?? "—"}</dd><small>Slot từ gói và mua thêm</small></div>
                    <div><dt>Slot đã sử dụng</dt><dd>{quota.used ?? "—"}</dd><small>Gồm cả hồ sơ đã xóa</small></div>
                    <div><dt>Hồ sơ đã xóa</dt><dd>{quota.wiped ?? "—"}</dd><small>Vẫn tính là slot đã sử dụng</small></div>
                  </dl>
                  <p>Gói Gia đình: <b>{quota.base ?? "—"} slot</b><span aria-hidden="true"> · </span>Đã mua thêm: <b>{quota.extra ?? "—"} slot</b></p>
                </div>
              </article>
            ) : (
              <article className="ws-slot-wallet-card" key={quota.context || quota.plan}>
                <div className="ws-slot-wallet-total"><span>Tổng sức chứa</span><strong>{quota.limit ?? 0}</strong><small>slot đã sở hữu</small></div>
                <div className="ws-slot-wallet-stats">
                  <div><span>Còn trống</span><strong>{quota.free ?? 0}</strong><small>Sẵn sàng cấp mới</small></div>
                  <div><span>Đã sử dụng</span><strong>{quota.used ?? 0}</strong><small>Đang dùng và đã xóa</small></div>
                  <div><span>Giữ cho lớp</span><strong>{quota.reserved ?? 0}</strong><small>Đã dành trước</small></div>
                </div>
                <footer><span>Gói gốc <b>{quota.base ?? 0}</b> + mua thêm <b>{quota.extra ?? 0}</b></span><span>Đã xóa <b>{quota.wiped ?? 0}</b> slot</span></footer>
              </article>
            ))}
          </div>
          {actor.role === "parent" ? (
            <p className="ws-slot-wallet-note"><span className="ws-family-capacity-note-label">Lưu ý:</span> Xóa hồ sơ con không hoàn lại slot. Hồ sơ đã xóa vẫn được tính vào số slot đã sử dụng.</p>
          ) : (
            <p className="ws-slot-wallet-note">Slot đã xóa vẫn được tính là đã sử dụng và không được hoàn lại.</p>
          )}
        </section>
      )}
      {error && (
        <p className="ws-notice" role="alert">
          {error}
        </p>
      )}
      {loading ? <Empty>Đang tải bảng giá…</Empty> : visiblePlans.length ? (
        <>
          {availablePlanRows.length > 0 && <section className="ws-package-section ws-base-package-section" aria-labelledby="base-package-title">
            <div className="ws-package-section-heading">
              <span className="ws-package-section-icon"><PackageCheck /></span>
              <div><span>Mở thêm không gian</span><h2 id="base-package-title">Gói khác có thể mua</h2><p>Mua một lần để mở thêm loại không gian học tập. Khu vực này không bao gồm pack tăng slot.</p></div>
            </div>
            <div className={`ws-grid ws-public-plans ${availablePlanRows.length === 1 ? "ws-public-plans--single" : "two"}`}>
              {availablePlanRows.map((plan) => {
                const copy = PLAN_COPY[plan.kind] || { name: plan.kind, description: "Gói học tập FinTeen.", benefits: [] };
                return <article className={`ws-card ws-plan ws-base-plan-card ws-plan-${String(plan.kind).toLowerCase()}`} key={plan.kind}>
                  <div className="ws-plan-info">
                    <div className="ws-row"><span className="ws-plan-type">Gói nền tảng</span></div>
                    <h3>{copy.name}</h3><p>{copy.description}</p>
                    <ul>{copy.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
                  </div>
                  <div className="ws-plan-purchase">
                    <div className="ws-plan-number">{money(plan.price)}<span>Thanh toán một lần</span></div>
                    <button className="ws-btn primary" disabled={Boolean(buying)} onClick={() => void buy(plan.kind, false, 1)}>
                      {buying === plan.kind ? "Đang tạo đơn…" : `Mua ${copy.name}`}
                    </button>
                    <small>Gói mở quyền sử dụng và cấp sẵn số slot ban đầu.</small>
                  </div>
                </article>;
              })}
            </div>
          </section>}

          {addonPlans.length > 0 && <section className="ws-package-section ws-addon-package-section" aria-labelledby="addon-package-title">
            <div className="ws-package-section-heading">
              <span className="ws-package-section-icon"><Boxes /></span>
              <div><span>Mua thêm sức chứa</span><h2 id="addon-package-title">Pack mở rộng</h2><p>Pack không phải gói mới. Pack chỉ cộng thêm slot vào gói đang sử dụng và không thay đổi quyền lợi hiện tại.</p></div>
            </div>
            <div className={`ws-addon-pack-grid ${addonPlans.length === 1 ? "is-single" : ""}`}>
              {addonPlans.map((plan) => {
                const copy = PLAN_COPY[plan.kind] || { name: plan.kind };
                const packInput = addonPacks[plan.kind] ?? "1";
                const packs = packCount(packInput);
                const setPacks = (value) => setAddonPacks((current) => ({ ...current, [plan.kind]: String(value) }));
                const slotsPerPack = Number(plan.addonSlots || 0);
                const available = plan.addonPrice != null;
                const quantityDisabled = !available || Boolean(buying);
                return <article className="ws-card ws-addon-pack-card" key={plan.kind}>
                  <div className="ws-addon-pack-copy">
                    <span className="ws-plan-type">Pack cho {copy.name}</span>
                    <h3>+{slotsPerPack} slot <small>mỗi pack</small></h3>
                    <p>Giữ nguyên gói hiện tại, chỉ tăng số người học có thể thêm.</p>
                    <strong>{available ? money(plan.addonPrice) : "Chưa mở bán"}<small>{available ? " / pack" : ""}</small></strong>
                  </div>
                  <div className="ws-addon-pack-order">
                    <div className="ws-pack-quantity-row">
                      <label htmlFor={`pack-quantity-${plan.kind}`}>Số pack</label>
                      <div className="ws-pack-quantity" role="group" aria-label={`Số pack cho ${copy.name}`}>
                        <button type="button" aria-label="Giảm số pack" disabled={quantityDisabled || packs <= 1} onClick={() => setPacks(packCount(packs - 1))}><Minus size={16} aria-hidden="true" /></button>
                        <input id={`pack-quantity-${plan.kind}`} type="number" inputMode="numeric" min="1" max="1000" step="1" disabled={quantityDisabled} value={packInput} onChange={(event) => setPacks(event.target.value)} onBlur={() => setPacks(packs)} />
                        <button type="button" aria-label="Tăng số pack" disabled={quantityDisabled || packs >= 1000} onClick={() => setPacks(packCount(packs + 1))}><Plus size={16} aria-hidden="true" /></button>
                      </div>
                    </div>
                    <div className="ws-addon-pack-summary"><span>Nhận thêm <strong>{slotsPerPack * packs} slot</strong></span><span>Tổng thanh toán <strong>{available ? money(Number(plan.addonPrice) * packs) : "—"}</strong></span></div>
                    <button className="ws-btn primary" disabled={Boolean(buying) || !available} onClick={() => void buy(plan.kind, true, packs)}>{buying === plan.kind ? "Đang tạo đơn…" : available ? `Mua ${packs} pack` : "Chưa mở bán pack"}</button>
                  </div>
                </article>;
              })}
            </div>
          </section>}
        </>
      ) : <Empty>Hiện chưa có gói nào được mở bán.</Empty>}
      <section className="ws-card ws-payment-history">
        <div className="ws-row">
          <div>
            <h2>Lịch sử thanh toán</h2>
            <p>Các giao dịch mua gói và mua thêm lượt hồ sơ, mới nhất trước.</p>
          </div>
          <button
            className="ws-btn"
            onClick={() => void loadPayments()}
            disabled={paymentsLoading}
          >
            <RefreshCw size={15} /> Cập nhật
          </button>
        </div>
        {paymentsLoading && !payments.length ? (
          <Empty>Đang tải lịch sử thanh toán…</Empty>
        ) : payments.length ? (
          <div className="ws-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Gói</th>
                  <th>Loại</th>
                  <th>Số tiền</th>
                  <th>Trạng thái</th>
                  <th>Mã giao dịch</th>
                  <th>Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((row) => (
                  <tr key={row.orderCode}>
                    <td>
                      <strong>{row.orderCode}</strong>
                    </td>
                    <td>{PLAN_NAME[row.kind] || row.kind}</td>
                    <td>
                      {row.purpose === "ADDON"
                        ? `${Number(row.packs || 1)} pack slot`
                        : row.purpose === "RENEW"
                          ? "Gia hạn cũ"
                          : "Mua gói"}
                    </td>
                    <td>
                      <strong>{money(row.amount)}</strong>
                    </td>
                    <td>
                      <span
                        className={`ws-payment-status ${String(row.status).toLowerCase()}`}
                      >
                        {PAYMENT_STATUS[row.status] || row.status}
                      </span>
                    </td>
                    <td>
                      <strong>{row.bankReference || "—"}</strong>
                    </td>
                    <td>
                      {paymentDateTime(row.paidAt || row.createdAt)}
                      <small>
                        {row.paidAt
                          ? "Thời điểm thanh toán"
                          : "Thời điểm tạo đơn"}
                      </small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>Bạn chưa có giao dịch thanh toán nào.</Empty>
        )}
        {hasMorePayments && (
          <button
            className="ws-btn ws-load-more"
            disabled={paymentsLoading}
            onClick={() => void loadPayments(paymentPage + 1, true)}
          >
            {paymentsLoading ? "Đang tải…" : "Xem thêm giao dịch"}
          </button>
        )}
      </section>
      {payment && (
        <div
          className="payment-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Thanh toán gói học tập"
        >
          <Suspense fallback={<PageLoader compact label="Đang mở thanh toán…" />}>
            <PaymentResult
              payment={payment}
              onClose={() => {
                setPayment(null);
                try { sessionStorage.removeItem(paymentStorageKey); } catch { /* Ignore unavailable storage. */ }
                void loadPayments();
              }}
            />
          </Suspense>
        </div>
      )}
    </>
  );
}
export function Settings() {
  const { actor } = useWorkspace();
  return <AccountSettings actor={actor} />;
}
