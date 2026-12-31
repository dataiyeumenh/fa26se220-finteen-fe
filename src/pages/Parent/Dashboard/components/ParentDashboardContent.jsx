import { CoinSummary } from "../../../LearnerReport/components/CoinReport";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Users,
  UserPlus,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Heading } from "../../../../features/workspace/ui";
import { ContentSkeleton } from "@/components/feedback/LoadingState";

export default function ParentDashboardContent({ actor, dashboardState }) {
  const { dashboard, loading, error, refetch } = dashboardState;
  const group = dashboard?.group;
  const slots = dashboard?.slots || [];
  const active = slots.filter(s => s.status === "ACTIVE").length;
  return (
    <>
      <Heading
        title={`Chào ${actor.name}!`}
        description="Tình hình học tập của các con trong gia đình."
      >
        <button
          className="ws-btn"
          onClick={() => void refetch()}
          disabled={loading}
        >
          Làm mới
        </button>
      </Heading>
      {error && (
        <p className="ws-notice" role="alert">
          {error}
        </p>
      )}
      {loading && !dashboard ? (
        <ContentSkeleton label="Đang tải tổng quan gia đình…" />
      ) : !group ? (
        <section className="ws-overview-hero">
          <div>
            <span className="ws-overview-kicker">BẮT ĐẦU THIẾT LẬP</span>
            <h2>Tạo không gian gia đình</h2>
            <p>Mở nhóm gia đình để tạo hồ sơ và mã đăng nhập cho các con.</p>
            <Link className="ws-btn primary" to="/dashboard/learners">
              Thiết lập ngay <ArrowRight size={16} />
            </Link>
          </div>
          <Users />
        </section>
      ) : (
        <>
          <section className="ws-overview-live">
            <div>
              <span className="ws-overview-kicker">
                {group.closedAt ? "NHÓM ĐÃ KẾT THÚC" : "ĐANG HOẠT ĐỘNG"}
              </span>
              <h2>{group.name}</h2>
              <p>Theo dõi hành trình của các con tại một nơi.</p>
              <div className="ws-actions">
                <Link className="ws-btn primary" to="/dashboard/reports">
                  Xem báo cáo chi tiết <ArrowRight size={16} />
                </Link>
                <Link className="ws-btn" to="/dashboard/learners">
                  Quản lý hồ sơ
                </Link>
              </div>
            </div>
            <div className="ws-overview-live-score">
              <Activity />
              <strong>{slots.filter(s => s.started).length}</strong>
              <span>hồ sơ đã bắt đầu chơi</span>
            </div>
          </section>
          {slots.filter(s => s.started).map(slot => <CoinSummary key={slot.id} slot={slot} groupId={group.id}/>)}
          <div className="ws-overview-metrics">
            <Link to="/dashboard/learners">
              <span>
                <Users />
              </span>
              <div>
                <small>TỔNG HỒ SƠ</small>
                <strong>{slots.length}</strong>
                <p>{active} đang hoạt động</p>
              </div>
            </Link>
            <Link to="/dashboard/reports"><span><CheckCircle2 /></span><div><small>ĐÃ BẮT ĐẦU</small><strong>{slots.filter(s => s.started).length}</strong><p>Hành trình 14 ngày</p></div></Link>
            <Link to="/dashboard/learners">
              <span>
                <BookOpen />
              </span>
              <div>
                <small>NHÓM GIA ĐÌNH</small>
                <strong>{dashboard.groupCount}</strong>
                <p>
                  {active}/{group.slotLimit} chỗ đang dùng
                </p>
              </div>
            </Link>
            <Link to="/dashboard/learners">
              <span>
                <UserPlus />
              </span>
              <div>
                <small>SLOT KHẢ DỤNG</small>
                <strong>{dashboard.quota?.free ?? "—"}</strong>
                <p>{dashboard.quota?.free == null ? "Chưa có dữ liệu slot" : "Số chỗ còn lại để tạo hồ sơ con"}</p>
              </div>
            </Link>
          </div>

        </>
      )}
    </>
  );
}
