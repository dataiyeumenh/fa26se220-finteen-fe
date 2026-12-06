import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Archive,
  BadgeDollarSign,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Gift,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Save,
  ShieldCheck,
  UserCog,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import useAdminDashboard, {
  useAdminEntitlement,
  useAdminPlans,
  useAdminRoleAccounts,
  useAdminRoleLogs,
  useAdminRoles,
  useAdminTransactions,
} from "../hooks/useAdminDashboard";
import "../styles/admin.css";
import "../styles/admin-modern.css";
import ArchiveSettingsTab from "./ArchiveSettingsTab";
import AiKeysPage from "../../../../features/studio/AiKeysPage";
import ResponsiveSidebar from "@/components/shared/ResponsiveSidebar";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  AdminAccountsTab,
  AdminOverviewTab,
  AdminTransactionsTab,
} from "./AdminInsightsTabs";
import AdminToast from "./AdminToast";
import { GrantPackQuantity, GrantPlanSelect } from "./GrantControls";
import { adminRoleLabel, planClassName, planLabel } from "../adminLabels";

const PLAN_KINDS = ["PARENT", "TEACHER"];
const STATUS_LABELS = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thất bại",
};
const TABS = [
  ["overview", "Tổng quan", LayoutDashboard],
  ["accounts", "Tài khoản", Users],
  ["plans", "Bảng giá", BadgeDollarSign],
  ["transactions", "Giao dịch", CreditCard],
  ["roles", "Phân quyền", UserCog],
  ["role-logs", "Nhật ký phân quyền", History],
  ["grant", "Cấp gói", Gift],
  ["archive", "Tự dọn tệp", Archive],
  ["ai-keys", "Khóa AI", KeyRound],
];
const ROLE_OPTIONS = [
  {
    id: "ADMIN",
    label: "Quản trị viên",
    description: "Toàn quyền quản trị giá, giao dịch, gói và vai trò.",
  },
  {
    id: "GAME_MANAGER",
    label: "Quản lý nội dung",
    description: "Điều phối quy trình và quản lý nội dung trò chơi.",
  },
  {
    id: "GAME_EDITOR",
    label: "Biên tập viên",
    description: "Tạo và chỉnh sửa nội dung trò chơi.",
  },
  {
    id: "GAME_REVIEWER",
    label: "Kiểm duyệt viên",
    description: "Xem xét và duyệt nội dung trước khi phát hành.",
  },
];
const ROLE_LABELS = Object.fromEntries(
  ROLE_OPTIONS.map((role) => [role.id, role.label]),
);
const money = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
const dateTime = (value) =>
  value
    ? new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(value))
    : "—";

function SummaryCards({ items }) {
  return (
    <div className="admin-summary-grid">
      {items.map(({ label, value, note, Icon = CheckCircle2, tone = "" }) => (
        <article
          className={`admin-card admin-summary-card ${tone}`}
          key={label}
        >
          <span>
            <Icon size={18} />
            {label}
          </span>
          <strong>{value}</strong>
          <small>{note}</small>
        </article>
      ))}
    </div>
  );
}

function Notice({ type = "info", children }) {
  return children ? <AdminToast key={String(children)} message={children} type={type}/> : null;
}

function PlansTab() {
  const [editing, setEditing] = useState({});
  const {
    plans,
    loading,
    saving,
    notice,
    load,
    save: savePlan,
  } = useAdminPlans({ autoRefresh: Object.keys(editing).length === 0 });
  const handleSave = async (event, kind) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const saved = await savePlan(kind, Number(form.get("price")), Number(form.get("addonPrice")));
    if (saved) setEditing(current => { const next = { ...current }; delete next[kind]; return next; });
  };
  return (
    <>
      <header className="admin-heading">
        <div>
          <span>QUẢN LÝ GÓI</span>
          <h1>Bảng giá</h1>
          <p>Giá mới chỉ áp dụng cho giao dịch được tạo sau khi cập nhật.</p>
        </div>
        <button
          className="admin-secondary"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw size={17} /> Làm mới
        </button>
      </header>
      <Notice type={notice?.type}>{notice?.text}</Notice>
      {loading ? (
        <div className="admin-loading">Đang tải bảng giá…</div>
      ) : (
        <div className="admin-plan-grid">
          {PLAN_KINDS.map((kind) => {
            const plan = plans[kind];
            return (
              <form
                className={`admin-card admin-plan-card ${kind.toLowerCase()}`}
                key={`${kind}-${plan?.updatedAt || "new"}`}
                onChangeCapture={() => setEditing(current => ({ ...current, [kind]: true }))}
                onSubmit={(event) => void handleSave(event, kind)}
              >
                <div className="admin-card-title">
                  <div className={`admin-plan-icon ${kind.toLowerCase()}`}>
                    <BadgeDollarSign />
                  </div>
                  <div>
                    <small>GÓI {kind}</small>
                    <h2>{kind === "PARENT" ? "Phụ huynh" : "Giáo viên"}</h2>
                  </div>
                </div>
                <div className="admin-plan-summary">
                  <span>{plan ? "Giá đang áp dụng" : "Thiết lập gói học"}</span>
                  <div>
                    <strong>{plan ? money(plan.price) : "Chưa mở bán"}</strong>
                    {plan && <small>· mua 1 lần, dùng mãi</small>}
                  </div>
                  <p>
                    {kind === "PARENT"
                      ? "Dành cho phụ huynh đồng hành cùng con."
                      : "Dành cho giáo viên tổ chức lớp học."}
                  </p>
                </div>
                <label>
                  Giá bán (VND)
                  <input
                    name="price"
                    type="number"
                    min="1"
                    step="1"
                    required
                    defaultValue={plan?.price || ""}
                    placeholder="99000"
                  />
                </label>
                <label>
                  Giá 1 pack thêm ({plan?.addonSlots ?? (kind === "PARENT" ? 2 : 20)} slot)
                  <input
                    name="addonPrice"
                    type="number"
                    min="1"
                    step="1"
                    defaultValue={plan?.addonPrice || ""}
                    placeholder="Để trống nếu chưa mở bán"
                  />
                </label>
                <p className="admin-meta">
                  {plan
                    ? `Cập nhật gần nhất: ${dateTime(plan.updatedAt)}`
                    : "Lưu lần đầu để gói xuất hiện ở trang mua gói."}
                </p>
                <button className="admin-primary" disabled={Boolean(saving)}>
                  <Save size={17} />
                  {saving === kind ? "Đang lưu…" : "Lưu bảng giá"}
                </button>
              </form>
            );
          })}
        </div>
      )}
    </>
  );
}

// Kept temporarily for compatibility with older snapshots; the new tab lives in AdminInsightsTabs.
// eslint-disable-next-line no-unused-vars
function TransactionsTab() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const size = 20;
  const { rows, loading, reconciling, notice, reload, reconcile } =
    useAdminTransactions(status, page, size);
  const paidRows = rows.filter((row) => row.status === "PAID");
  return (
    <>
      <header className="admin-heading">
        <div>
          <span>THANH TOÁN</span>
          <h1>Giao dịch</h1>
          <p>
            Danh sách mới nhất trước. Đối soát dùng khi nghi webhook PayOS chưa
            tới.
          </p>
        </div>
        <button className="admin-secondary" onClick={reload} disabled={loading}>
          <RefreshCw size={17} /> Làm mới
        </button>
      </header>
      {!loading && (
        <SummaryCards
          items={[
            {
              label: "Tổng giao dịch",
              value: rows.length,
              note: "Danh sách đang hiển thị",
              Icon: CreditCard,
            },
            {
              label: "Đã thanh toán",
              value: paidRows.length,
              note: `${money(paidRows.reduce((sum, row) => sum + Number(row.amount), 0))} ghi nhận`,
              Icon: CheckCircle2,
              tone: "green",
            },
            {
              label: "Chờ xử lý",
              value: rows.filter((row) => row.status === "PENDING").length,
              note: "Cần tiếp tục theo dõi",
              Icon: RefreshCw,
              tone: "purple",
            },
          ]}
        />
      )}
      <div className="admin-filter">
        <label>
          Trạng thái
          <select
            value={status}
            onChange={(event) => {
              setPage(0);
              setStatus(event.target.value);
            }}
          >
            <option value="">Tất cả</option>
            <option value="PENDING">Chờ thanh toán</option>
            <option value="PAID">Đã thanh toán</option>
            <option value="FAILED">Thất bại</option>
          </select>
        </label>
      </div>
      <Notice type={notice?.type}>{notice?.text}</Notice>
      <section className="admin-card admin-table-card">
        {loading ? (
          <div className="admin-loading">Đang tải giao dịch…</div>
        ) : rows.length ? (
          <div className="admin-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Đơn hàng</th>
                  <th>Khách hàng</th>
                  <th>Gói</th>
                  <th>Số tiền</th>
                  <th>Trạng thái</th>
                  <th>Thời gian</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.orderCode}
                    className={row.needsReview ? "needs-review" : ""}
                  >
                    <td>
                      <strong>{row.orderCode}</strong>
                      <small>
                        {row.purpose === "ADDON"
                          ? "Mua thêm slot"
                          : row.purpose === "RENEW"
                            ? "Gia hạn cũ"
                            : "Mua gói"}
                      </small>
                      {row.needsReview && (
                        <span className="admin-review-flag">CẦN KIỂM TRA</span>
                      )}
                    </td>
                    <td>
                      {row.email}
                      <small>{row.accountId}</small>
                    </td>
                    <td>
                      <span
                        className={`admin-chip ${planClassName(row.kind)}`}
                      >
                        {planLabel(row.kind)}
                      </span>
                      <small>
                        {row.purpose === "ADDON"
                          ? `${row.packs || 1} pack slot`
                          : "Quyền sử dụng vĩnh viễn"}
                      </small>
                    </td>
                    <td>
                      <strong>{money(row.amount)}</strong>
                      {row.note && (
                        <small className="admin-transaction-note">
                          {row.note}
                        </small>
                      )}
                    </td>
                    <td>
                      <span
                        className={`admin-status ${String(row.status).toLowerCase()}`}
                      >
                        {STATUS_LABELS[row.status] || row.status}
                      </span>
                    </td>
                    <td>
                      {dateTime(row.createdAt)}
                      <small>
                        {row.paidAt
                          ? `Thanh toán: ${dateTime(row.paidAt)}`
                          : "Chưa thanh toán"}
                      </small>
                    </td>
                    <td>
                      {row.status === "PENDING" && (
                        <button
                          className="admin-secondary compact"
                          disabled={Boolean(reconciling)}
                          onClick={() => void reconcile(row.orderCode)}
                        >
                          <RefreshCw size={15} />
                          {reconciling === String(row.orderCode)
                            ? "Đang đối soát…"
                            : "Đối soát"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty">Không có giao dịch phù hợp.</div>
        )}
      </section>
      <div className="admin-pagination">
        <button
          className="admin-secondary"
          disabled={loading || page === 0}
          onClick={() => setPage((value) => value - 1)}
        >
          ← Trang trước
        </button>
        <span>Trang {page + 1}</span>
        <button
          className="admin-secondary"
          disabled={loading || rows.length < size}
          onClick={() => setPage((value) => value + 1)}
        >
          Trang sau →
        </button>
      </div>
    </>
  );
}

function AccountCard({ account }) {
  return (
    <section className="admin-card admin-account-card">
      <div className="admin-account-avatar">
        {(account.displayName || account.email || "?")
          .trim()
          .charAt(0)
          .toUpperCase()}
      </div>
      <div>
        <span>TÀI KHOẢN ĐÃ CHỌN</span>
        <h2>{account.displayName || "Chưa đặt tên hiển thị"}</h2>
        <p>{account.email}</p>
        <small>ID: {account.id}</small>
      </div>
      <div className="admin-account-plans">
        <span>Gói hiện có</span>
        <div>
          {account.plans?.length ? (
            account.plans.map((plan) => (
              <b
                className={`admin-chip ${planClassName(plan)}`}
                key={plan}
              >
                {planLabel(plan)}
              </b>
            ))
          ) : (
            <em>Chưa có gói</em>
          )}
        </div>
      </div>
    </section>
  );
}

function InternalAccounts({
  selectedId,
  onSelect,
  reloadKey,
  disabled = false,
  purpose = "roles",
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(0);
  const size = 20;
  const { rows, loading, error, reload } = useAdminRoleAccounts(
    reloadKey,
    search.trim(),
    page,
    size,
  );
  const visibleRows = rows.filter((row) => {
    const matchesRole = !roleFilter || row.roles?.includes(roleFilter);
    return matchesRole;
  });
  return (
    <section className="admin-card admin-table-card admin-section">
      <div className="admin-section-heading">
        <div>
          <div className="admin-section-title">
            <h2>Tất cả tài khoản</h2>
            <span>{rows.length}</span>
          </div>
          <p>{purpose === "grant"
            ? "Chọn tài khoản trong danh sách để cấp gói hoặc pack."
            : "Chọn một tài khoản để xem, cấp hoặc thu hồi vai trò."}</p>
        </div>
        <button
          type="button"
          className="admin-secondary compact"
          disabled={loading || disabled}
          onClick={reload}
        >
          <RefreshCw size={15} />
          {loading ? "Đang tải…" : "Tải lại"}
        </button>
      </div>
      <Notice type="error">{error}</Notice>
      {(
        <div className="admin-role-list-toolbar">
          <label>
            Tìm trong danh sách
            <input
              value={search}
              disabled={disabled}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              placeholder="Tên hoặc email"
            />
          </label>
          <label>
            Vai trò
            <select
              value={roleFilter}
              disabled={disabled}
              onChange={(event) => setRoleFilter(event.target.value)}
            >
              <option value="">Tất cả vai trò</option>
              {ROLE_OPTIONS.map((role) => (
                <option value={role.id} key={role.id}>
                  {role.label}
                </option>
              ))}
            </select>
          </label>
          {(search || roleFilter) && (
            <button
              type="button"
              className="admin-secondary compact"
              disabled={disabled}
              onClick={() => {
                setSearch("");
                setRoleFilter("");
                setPage(0);
              }}
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}
      {loading && !rows.length ? (
        <div className="admin-loading">Đang tải danh sách…</div>
      ) : visibleRows.length ? (
        <div className="admin-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th>Vai trò</th>
                <th>Gói</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr
                  key={row.id}
                  className={row.id === selectedId ? "active" : ""}
                >
                  <td>
                    <strong>
                      {row.displayName || "Chưa đặt tên hiển thị"}
                    </strong>
                    <small>{row.email}</small>
                  </td>
                  <td>
                    <div className="admin-chip-list">
                      {(row.roles || []).map((role) => (
                        <span
                          className={`admin-chip ${role === "ADMIN" ? "purple" : ""}`}
                          key={role}
                        >
                          {adminRoleLabel(role)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div className="admin-chip-list">
                      {row.plans?.length ? (
                        row.plans.map((plan) => (
                          <span
                            className={`admin-chip ${planClassName(plan)}`}
                            key={plan}
                          >
                            {planLabel(plan)}
                          </span>
                        ))
                      ) : (
                        <em>Chưa có gói</em>
                      )}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="admin-secondary compact"
                      disabled={disabled || loading}
                      aria-label={`${purpose === "grant" ? "Cấp gói cho" : "Quản lý"} ${row.email}`}
                      onClick={() => onSelect(row)}
                    >
                      {row.id === selectedId ? "Đang chọn" : purpose === "grant" ? "Cấp gói" : "Quản lý"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-empty">
          {rows.length
            ? "Không có tài khoản phù hợp bộ lọc."
            : "Không có tài khoản nào trong trang này."}
        </div>
      )}
      <div className="admin-pagination">
        <button
          className="admin-secondary"
          disabled={disabled || loading || page === 0}
          onClick={() => setPage((value) => Math.max(0, value - 1))}
        >
          ← Trang trước
        </button>
        <span>Trang {page + 1}</span>
        <button
          className="admin-secondary"
          disabled={disabled || loading || rows.length < size}
          onClick={() => setPage((value) => value + 1)}
        >
          Trang sau →
        </button>
      </div>
    </section>
  );
}

function RolesTab({ actor }) {
  const [reason, setReason] = useState("");
  const reasonRef = useRef(null);
  const [pending, setPending] = useState(null);
  const roles = useAdminRoles();
  const { account, busy, notice, listVersion, changeRole, setNotice } = roles;
  const chooseAccount = (value) => {
    roles.chooseAccount(value);
    setPending(null);
    setReason("");
  };
  const requestChange = (role, action) => {
    if (!reason.trim()) {
      setNotice({
        type: "error",
        text: "Vui lòng nhập lý do trước khi thay đổi vai trò.",
      });
      reasonRef.current?.focus();
      return;
    }
    setNotice(null);
    setPending({ role, action });
  };
  const confirmChange = async () => {
    if (!account || !pending) return;
    if (await changeRole({ ...pending, reason })) {
      setReason("");
      setPending(null);
    }
  };
  return (
    <>
      <header className="admin-heading">
        <div>
          <span>QUẢN LÝ TRUY CẬP</span>
          <h1>Phân quyền tài khoản</h1>
          <p>Tìm và chọn bất kỳ tài khoản nào để cấp hoặc thu hồi vai trò.</p>
        </div>
      </header>
      <InternalAccounts
        selectedId={account?.id}
        onSelect={chooseAccount}
        reloadKey={listVersion}
        disabled={busy}
      />
      {!account && <Notice type={notice?.type}>{notice?.text}</Notice>}
      {account && (
        <div
          className="admin-role-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-manager-title"
        >
          <div className="admin-role-modal-panel">
            <div className="admin-role-modal-heading">
              <div>
                <span>QUẢN LÝ TRUY CẬP</span>
                <h2 id="role-manager-title">Phân quyền tài khoản</h2>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                disabled={busy}
                onClick={() => chooseAccount(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="admin-role-modal-body">
              <AccountCard account={account} />
              <section className="admin-role-section">
                <div className="admin-section-heading plain">
                  <div>
                    <h2>Vai trò nội bộ</h2>
                    <p>Nhập lý do, sau đó chọn vai trò cần cấp hoặc thu hồi.</p>
                  </div>
                </div>
                <label className="admin-reason">
                  Lý do thay đổi
                  <textarea
                    ref={reasonRef}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    aria-invalid={
                      notice?.type === "error" && !reason.trim()
                        ? true
                        : undefined
                    }
                    aria-describedby={
                      notice && !pending ? "role-change-notice" : undefined
                    }
                    maxLength="255"
                    required
                    placeholder="Ghi rõ lý do cấp hoặc thu hồi vai trò…"
                  />
                  <small>{reason.length}/255 ký tự</small>
                </label>
                {!pending && notice && (
                  <div id="role-change-notice">
                    <Notice type={notice.type}>{notice.text}</Notice>
                  </div>
                )}
                <div className="admin-role-grid">
                  {ROLE_OPTIONS.map((role) => {
                    const active = account.roles?.includes(role.id);
                    const selfAdmin =
                      active && role.id === "ADMIN" && account.id === actor?.id;
                    return (
                      <article
                        className={`admin-card admin-role-card ${active ? "active" : ""}`}
                        key={role.id}
                      >
                        <div>
                          <span className="admin-role-state">
                            {active ? (
                              <>
                                <CheckCircle2 size={15} /> Đang có quyền
                              </>
                            ) : (
                              "Chưa được cấp"
                            )}
                          </span>
                          <h3>{role.label}</h3>
                          <code>{role.id}</code>
                          <p>{role.description}</p>
                        </div>
                        <div className="admin-role-actions">
                          <button
                            type="button"
                            className={
                              active ? "admin-danger" : "admin-primary"
                            }
                            disabled={busy || selfAdmin}
                            title={
                              selfAdmin
                                ? "Bạn không thể tự thu hồi quyền quản trị viên của mình."
                                : ""
                            }
                            onClick={() =>
                              requestChange(
                                role.id,
                                active ? "revoke" : "grant",
                              )
                            }
                          >
                            {active ? "Thu hồi vai trò" : "Cấp vai trò"}
                          </button>
                          {selfAdmin && (
                            <small className="admin-role-warning">
                              Không thể tự thu hồi quyền quản trị viên.
                            </small>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
      {pending && (
        <div
          className="admin-confirm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="role-confirm-title"
        >
          <div className="admin-card">
            <span>XÁC NHẬN THAY ĐỔI</span>
            <h2 id="role-confirm-title">
              {pending.action === "grant" ? "Cấp" : "Thu hồi"} vai trò{" "}
              {pending.role}?
            </h2>
            <p>
              Tài khoản <strong>{account.email}</strong> sẽ được cập nhật quyền
              ngay lập tức.
            </p>
            <blockquote>{reason}</blockquote>
            <Notice type={notice?.type}>{notice?.text}</Notice>
            {pending.role === "ADMIN" && pending.action === "grant" && (
              <p className="admin-confirm-warning">
                Vai trò quản trị viên có toàn quyền quản trị hệ thống. Hãy chắc chắn đây
                là đúng người.
              </p>
            )}
            <div>
              <button
                className="admin-secondary"
                disabled={busy}
                onClick={() => setPending(null)}
              >
                Hủy
              </button>
              <button
                className={
                  pending.action === "revoke" ? "admin-danger" : "admin-primary"
                }
                disabled={busy}
                onClick={() => void confirmChange()}
              >
                {busy ? "Đang xử lý…" : "Xác nhận"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function RoleLogsTab() {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const size = 50;
  const { rows, pagination, loading, error, startLoading, reload } = useAdminRoleLogs(
    "",
    page,
    size,
  );
  const keyword = search.trim().toLowerCase();
  const visibleRows = rows.filter((row) => {
    const matchesSearch =
      !keyword ||
      `${row.actorEmail || ""} ${row.targetEmail || ""} ${row.reason || ""} ${row.role || ""}`
        .toLowerCase()
        .includes(keyword);
    const matchesAction = action === "" || String(row.granted) === action;
    return matchesSearch && matchesAction;
  });
  const clearFilters = () => {
    setSearch("");
    setAction("");
    setPage(0);
  };
  const changePage = (nextPage) => {
    startLoading();
    setPage(nextPage);
  };
  return (
    <>
      <header className="admin-heading">
        <div>
          <span>KIỂM SOÁT TRUY CẬP</span>
          <h1>Nhật ký phân quyền</h1>
          <p>
            Theo dõi ai đã cấp hoặc thu hồi vai trò, tài khoản bị tác động, lý
            do và thời gian thực hiện.
          </p>
        </div>
        <button className="admin-secondary" disabled={loading} onClick={reload}>
          <RefreshCw size={17} /> Làm mới
        </button>
      </header>
      <div className="admin-filter admin-role-log-filter" role="search" aria-label="Lọc nhật ký phân quyền">
        <label>
          Tìm trong trang
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Email, vai trò hoặc lý do"
          />
        </label>
        <label>
          Thao tác trong trang
          <select
            value={action}
            onChange={(event) => setAction(event.target.value)}
          >
            <option value="">Tất cả</option>
            <option value="true">Cấp vai trò</option>
            <option value="false">Thu hồi vai trò</option>
          </select>
        </label>
        <button type="button" className="admin-secondary admin-clear-filters" disabled={!search && !action} onClick={clearFilters}><X size={15}/>Xóa bộ lọc</button>
      </div>
      <p className="admin-role-log-results" role="status">{loading ? "Đang tải nhật ký…" : `Hiển thị ${visibleRows.length}/${rows.length} nhật ký trong trang · ${pagination.totalElements} nhật ký tổng cộng`}</p>
      <Notice type="error">{error}</Notice>
      <section className="admin-card admin-table-card admin-role-log-table">
        {loading ? (
          <div className="admin-loading">Đang tải nhật ký…</div>
        ) : visibleRows.length ? (
          <div className="admin-table-wrap">
            <table>
              <colgroup>
                <col className="admin-log-col-time" />
                <col className="admin-log-col-actor" />
                <col className="admin-log-col-action" />
                <col className="admin-log-col-target" />
                <col className="admin-log-col-reason" />
              </colgroup>
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Người thực hiện</th>
                  <th>Thao tác</th>
                  <th>Tài khoản bị tác động</th>
                  <th>Lý do</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => {
                  const ActionIcon = row.granted ? UserPlus : UserMinus;
                  return (
                    <tr key={row.id}>
                      <td>{dateTime(row.createdAt)}</td>
                      <td>
                        <strong>{row.actorEmail}</strong>
                        <small>{row.actorId}</small>
                      </td>
                      <td>
                        <div
                          className={`admin-log-event ${row.granted ? "grant" : "revoke"}`}
                        >
                          <span>
                            <ActionIcon size={16} />
                          </span>
                          <div>
                            <strong>
                              {row.granted ? "Cấp vai trò" : "Thu hồi vai trò"}
                            </strong>
                            <small>
                              {ROLE_LABELS[row.role] || row.role}
                              <code>{row.role}</code>
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>{row.targetEmail}</strong>
                        <small>{row.targetId}</small>
                      </td>
                      <td className="admin-log-reason">{row.reason}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty">
            {rows.length
              ? "Không có nhật ký phù hợp bộ lọc trong trang này."
              : "Chưa có lịch sử cấp hoặc thu hồi vai trò."}
          </div>
        )}
      </section>
      <div className="admin-pagination">
        <button
          className="admin-secondary"
          disabled={loading || page === 0}
          onClick={() => changePage(page - 1)}
        >
          ← Trang trước
        </button>
        <span>
          Trang {page + 1}/{Math.max(1, pagination.totalPages)} · {pagination.totalElements} bản ghi
        </span>
        <button
          className="admin-secondary"
          disabled={loading || page + 1 >= pagination.totalPages}
          onClick={() => changePage(page + 1)}
        >
          Trang sau →
        </button>
      </div>
    </>
  );
}

function GrantTab() {
  const { account, busy, notice, listVersion, chooseAccount, grant, grantPack, dismissNotice } = useAdminEntitlement();
  const [planKind, setPlanKind] = useState("PARENT");
  const [packKind, setPackKind] = useState("PARENT");
  const [packInput, setPackInput] = useState("1");
  const [openPlanSelect, setOpenPlanSelect] = useState(null);
  const selectedTriggerRef = useRef(null);
  const selectAccount = (value) => {
    selectedTriggerRef.current = document.activeElement;
    setPlanKind("PARENT");
    setPackKind("PARENT");
    setPackInput("1");
    setOpenPlanSelect(null);
    chooseAccount(value);
  };
  const submitPlan = async (event) => {
    event.preventDefault();
    if (!account) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const saved = await grant({
      kind: form.get("kind"),
      reason: form.get("reason"),
    });
    if (saved) {
      formElement.reset();
      setPlanKind("PARENT");
    }
  };
  const submitPack = async (event) => {
    event.preventDefault();
    if (!account) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const saved = await grantPack({
      kind: form.get("kind"),
      packs: Number(form.get("packs")),
      reason: form.get("reason"),
    });
    if (saved) {
      formElement.reset();
      setPackKind("PARENT");
      setPackInput("1");
    }
  };
  return (
    <>
      <header className="admin-heading">
        <div>
          <span>HỖ TRỢ TÀI KHOẢN</span>
          <h1>Cấp gói thủ công</h1>
          <p>
            Dùng cho tài khoản trải nghiệm hoặc đền bù. Mỗi lần cấp đều cần ghi
            rõ lý do.
          </p>
        </div>
      </header>
      <InternalAccounts
        selectedId={account?.id}
        onSelect={selectAccount}
        reloadKey={listVersion}
        disabled={busy}
        purpose="grant"
      />
      <Dialog open={Boolean(account)} onOpenChange={(open) => {
        if (!open && !busy) chooseAccount(null);
      }}>
        <DialogContent
          layout="admin-grant"
          className="admin-shell admin-grant-dialog"
          aria-busy={busy}
          onEscapeKeyDown={(event) => {
            if (busy || openPlanSelect) event.preventDefault();
            if (openPlanSelect) setOpenPlanSelect(null);
          }}
          onPointerDownOutside={(event) => { if (busy) event.preventDefault(); }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            selectedTriggerRef.current?.focus({ preventScroll: true });
          }}
        >
          <header className="admin-grant-dialog-header">
            <DialogTitle className="admin-grant-dialog-title">Cấp gói thủ công</DialogTitle>
            <DialogDescription>Kiểm tra người nhận và ghi rõ lý do trước khi cấp gói hoặc pack.</DialogDescription>
          </header>
          {notice?.text && (
            <AdminToast key={notice.text} message={notice.text} type={notice.type} onClose={dismissNotice}/>
          )}
          {account && <section className="admin-grant-dialog-body" aria-label="Cấp gói cho tài khoản đã chọn" key={account.id}>
          <AccountCard account={account} />
          <div className="admin-grant-layout">
            <div className="admin-grant-forms">
              <form className="admin-card admin-form" onSubmit={(event) => void submitPlan(event)}>
                <div>
                  <span className="admin-form-kicker">GÓI GỐC</span>
                  <h2>Cấp quyền sử dụng vĩnh viễn</h2>
                </div>
                <div className="admin-grant-field">
                  <label htmlFor="grant-plan-kind">Loại gói</label>
                  <GrantPlanSelect id="grant-plan-kind" value={planKind} onChange={setPlanKind} disabled={busy} open={openPlanSelect === "plan"} onOpenChange={open => setOpenPlanSelect(open ? "plan" : null)}/>
                </div>
                <label>Lý do cấp gói<textarea name="reason" required maxLength="255" placeholder="Ví dụ: Tài khoản dùng thử cho buổi demo…"/></label>
                <button className="admin-primary" disabled={busy}><Gift size={17}/>{busy ? "Đang cấp…" : "Cấp gói vĩnh viễn"}</button>
              </form>
              <form className="admin-card admin-form" onSubmit={(event) => void submitPack(event)}>
                <div>
                  <span className="admin-form-kicker">MUA THÊM SLOT</span>
                  <h2>Cấp pack thủ công</h2>
                </div>
                <div className="admin-form-row">
                  <div className="admin-grant-field">
                    <label htmlFor="grant-pack-kind">Loại gói</label>
                    <GrantPlanSelect id="grant-pack-kind" value={packKind} onChange={setPackKind} disabled={busy} pack open={openPlanSelect === "pack"} onOpenChange={open => setOpenPlanSelect(open ? "pack" : null)}/>
                  </div>
                  <div className="admin-grant-field">
                    <label htmlFor="grant-pack-count">Số pack</label>
                    <GrantPackQuantity value={packInput} onChange={setPackInput} disabled={busy}/>
                  </div>
                </div>
                <p className="admin-pack-total" aria-live="polite">{Math.min(1000, Math.max(1, Math.floor(Number(packInput) || 1)))} pack · Thêm {(Math.min(1000, Math.max(1, Math.floor(Number(packInput) || 1))) * (packKind === "TEACHER" ? 20 : 2)).toLocaleString("vi-VN")} chỗ học</p>
                <label>Lý do cấp pack<textarea name="reason" required maxLength="255" placeholder="Ví dụ: Đền bù sự cố dịch vụ…"/></label>
                <button className="admin-primary" disabled={busy}><Gift size={17}/>{busy ? "Đang cấp…" : "Xác nhận cấp pack"}</button>
              </form>
            </div>
            <aside className="admin-card admin-help">
              <ShieldCheck />
              <h2>Kiểm tra trước khi cấp</h2>
              <ul>
                <li>Email và tên tài khoản phải đúng người nhận.</li>
                <li>Gói gốc được cấp vĩnh viễn và mỗi loại chỉ được cấp một lần.</li>
                <li>Pack chỉ cấp cho tài khoản đã có gói gốc cùng loại.</li>
                <li>Số lượng pack cho phép từ 1 đến 1.000.</li>
                <li>Ghi lý do cụ thể để thuận tiện đối soát.</li>
                <li>Gói có hiệu lực ngay sau khi máy chủ xác nhận.</li>
              </ul>
            </aside>
          </div>
          </section>}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function AdminDashboardContent({ actor }) {
  const [tab, setTab] = useState("overview");
  const [transactionQuery, setTransactionQuery] = useState("");
  const { logout } = useAdminDashboard();
  const content =
    tab === "overview" ? (
      <AdminOverviewTab onNavigate={setTab} />
    ) : tab === "accounts" ? (
      <AdminAccountsTab
        onShowTransactions={(email) => {
          setTransactionQuery(email);
          setTab("transactions");
        }}
      />
    ) : tab === "archive" && actor?.roles?.includes("ADMIN") ? (
      <ArchiveSettingsTab />
    ) : tab === "ai-keys" ? (
      <AiKeysPage />
    ) : tab === "transactions" ? (
      <AdminTransactionsTab
        initialQuery={transactionQuery}
      />
    ) : tab === "roles" ? (
      <RolesTab actor={actor} />
    ) : tab === "role-logs" ? (
      <RoleLogsTab />
    ) : tab === "grant" ? (
      <GrantTab />
    ) : (
      <PlansTab />
    );
  return (
    <div className={`admin-shell${tab === "overview" ? " admin-saas-shell" : ""}`}>
      <ResponsiveSidebar className="admin-sidebar" scopeClass="admin-shell" title="Quản trị hệ thống" role="admin">
        <a className="admin-brand" href="/">
          <img src="/brand/finteen-logo-v2.webp" alt="FinTeen" />
          <small>Quản trị hệ thống</small>
        </a>
        <div className="admin-user">
          <ShieldCheck />
          <div>
            <strong>
              {actor?.displayName || actor?.name || "Quản trị viên"}
            </strong>
            <small>{actor?.email}</small>
          </div>
        </div>
        <nav aria-label="Điều hướng quản trị">
          <Link className="admin-studio-link" to="/internal/chapters">
            <BookOpen size={19} /> Quản lý nội dung
          </Link>
          {TABS.filter(([id]) => id !== "archive" || actor?.roles?.includes("ADMIN")).map(([id, label, Icon]) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              data-navigation-item
              aria-current={tab === id ? "page" : undefined}
              onClick={() => {
                if (id === "transactions") setTransactionQuery("");
                setTab(id);
              }}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>
        <button className="admin-logout" onClick={logout}>
          <LogOut size={18} /> Đăng xuất
        </button>
      </ResponsiveSidebar>
      <main className="admin-main">
        <div className="admin-topbar">
          <span>Hệ thống quản trị FinTeen</span>
          <span className="admin-admin-badge">
            <ShieldCheck size={15} /> Quản trị viên
          </span>
        </div>
        <div className="admin-content">{content}</div>
      </main>
    </div>
  );
}
