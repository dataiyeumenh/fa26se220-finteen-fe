import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  Check,
  Gamepad2,
  Menu,
  MousePointer2,
  ShieldCheck,
  X,
} from "lucide-react";
import { Footer } from "@/components/shared/Footer";
import "@/components/home/home-colors.css";
import "./knowledge-framework.css";

const milestones = [
  ["Ngày 1–3", "Những đồng xu đầu tiên", "/images/home-new/day-01-packing.webp", ["Kiếm tiền từ công việc đã thỏa thuận", "Cân nhắc trước khi chi tiêu"]],
  ["Ngày 4–8", "Lời hứa và tiền của người khác", "/images/home-new/day-04.webp", ["Giữ lời hẹn trả tiền", "Xử lý khi nhặt được đồ hoặc nhận nhầm tiền thừa"]],
  ["Ngày 9–13", "Cân nhắc trước khi quyết định", "/images/home-new/day-10.webp", ["Cân nhắc khi giá thay đổi hoặc món đồ đang thịnh hành", "Hẹn rõ thời hạn trước khi cho mượn"]],
  ["Ngày 14", "Ngày hội ở nhà văn hóa", "/images/home-new/day-14-festival.webp", ["Nhìn lại những lựa chọn trước đó", "Quyết định cách dùng số xu đã dành dụm"]],
];

function KnowledgeHeader() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <header className="knowledge-header">
      <div className="knowledge-shell knowledge-header__inner">
        <Link to="/" className="knowledge-brand" aria-label="FinTeen - Trang chủ">
          <img src="/brand/finteen-logo-v2.webp" alt="FinTeen" />
        </Link>
        <nav className="knowledge-nav" aria-label="Điều hướng chính">
          <Link to="/#danh-cho-ai">Dành cho ai</Link>
          <Link className="is-active" to="/khung-kien-thuc">Khung kiến thức</Link>
          <Link to="/#bao-cao">Báo cáo</Link>
        </nav>
        <div className="knowledge-header__actions">
          <button className="knowledge-login" onClick={() => navigate("/login")}>Đăng nhập</button>
          <button className="knowledge-start" onClick={() => navigate("/register")}>Bắt đầu</button>
        </div>
        <button className="knowledge-menu" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={open ? "Đóng menu" : "Mở menu"}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav className="knowledge-mobile-nav" aria-label="Điều hướng trên điện thoại">
          <Link to="/#danh-cho-ai">Dành cho ai</Link>
          <Link to="/khung-kien-thuc">Khung kiến thức</Link>
          <Link to="/#bao-cao">Báo cáo</Link>
          <button onClick={() => navigate("/login")}>Đăng nhập</button>
          <button className="knowledge-start" onClick={() => navigate("/register")}>Bắt đầu</button>
        </nav>
      )}
    </header>
  );
}

export default function KnowledgeFramework() {
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="knowledge-page home-v2">
      <KnowledgeHeader />
      <main>
        <section className="knowledge-hero">
          <div className="knowledge-shell knowledge-hero__layout">
            <div className="knowledge-hero__copy">
              <h1>Con sẽ học gì cùng FinTeen?</h1>
              <p>Khung kiến thức được thiết kế để phụ huynh biết rõ nội dung trước khi trẻ bắt đầu. Qua 14 ngày chơi, trẻ theo chân Bé trong kỳ nghỉ hè, tự quyết định cách kiếm, tiêu và để dành những đồng xu đầu tiên.</p>
              <a href="#hanh-trinh" className="knowledge-primary-link">Xem hành trình 14 ngày <ArrowRight /></a>
            </div>
            <div className="knowledge-hero__image">
              <img src="/images/home-new/hero-13-day-journey.webp" alt="Bé, Minh và Nam trên đường đến ngày hội khu phố" />
            </div>
          </div>
        </section>

        <section className="knowledge-facts" aria-label="Thông tin tổng quan">
          <div className="knowledge-shell knowledge-facts__grid">
            <article><Gamepad2 /><div><h2>14 ngày chơi</h2><p>Từ những đồng xu đầu tiên đến ngày hội.</p></div></article>
            <article><CalendarDays /><div><h2>Dành cho tuổi 8–12</h2><p>Nội dung gắn với nhu cầu thật của lứa tuổi.</p></div></article>
            <article><MousePointer2 /><div><h2>Học qua lựa chọn</h2><p>Trẻ thử quyết định và thấy ngay hệ quả tài chính.</p></div></article>
          </div>
        </section>

        <section id="hanh-trinh" className="knowledge-curriculum">
          <div className="knowledge-shell">
            <div className="knowledge-section-heading">
              <div><h2>Hành trình 14 ngày</h2><p>Bốn mốc để xem trước câu chuyện và kỹ năng trẻ sẽ luyện tập.</p></div>
              <span><BookOpenCheck /> Câu chuyện thay đổi theo lựa chọn của trẻ</span>
            </div>
            <div className="knowledge-chapters">
              {milestones.map(([days, title, image, goals]) => (
                <article className="knowledge-chapter" key={days}>
                  <div className="knowledge-chapter__image"><img src={image} alt="" loading="lazy" decoding="async" /></div>
                  <div className="knowledge-chapter__content">
                    <div className="knowledge-chapter__title"><span>{days}</span><h3>{title}</h3></div>
                    <ul>{goals.map((goal) => <li key={goal}><Check /> <span>{goal}</span></li>)}</ul>
                    <p className="knowledge-chapter__game"><Gamepad2 /><strong>Mini-game:</strong> {chapter.game}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="knowledge-source">
          <div className="knowledge-shell knowledge-source__inner">
            <ShieldCheck />
            <div><h2>Nội dung có định hướng rõ ràng</h2><p>Trẻ luyện cách dành tiền cho mục tiêu, giữ lời hẹn và phân biệt tiền của mình với tiền cần trả lại qua những tình huống trong khu phố.</p></div>
          </div>
        </section>

        <section className="knowledge-cta">
          <div className="knowledge-shell knowledge-cta__inner">
            <div><h2>Sẵn sàng để trẻ bắt đầu hành trình?</h2><p>Người lớn tạo tài khoản và mở hồ sơ; trẻ tham gia bằng mã truy cập và PIN.</p></div>
            <button onClick={() => navigate("/register")}>Bắt đầu cùng FinTeen <ArrowRight /></button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
