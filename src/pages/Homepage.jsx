import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight, BarChart3, BookOpenCheck, Check,
  CircleDollarSign, ClipboardCheck, Gamepad2, GraduationCap,
  KeyRound, Menu, Play, School, ShieldCheck, UserRoundPlus, Users, X,
} from "lucide-react";
import "@/components/home/home-colors.css";
import { Footer } from "@/components/shared/Footer";

const audiences = [
  {
    id: "parent", icon: Users, label: "Phụ huynh",
    title: "Đồng hành mà không gây áp lực",
    description: "Tạo hồ sơ cho con, mở quyền truy cập và xem báo cáo sau từng chặng học.",
    detail: "Cùng con trò chuyện về lý do con giữ lại hoặc tiêu số xu mình kiếm được.",
  },
  {
    id: "teacher", icon: School, label: "Giáo viên",
    title: "Dễ triển khai cho cả lớp",
    description: "Tạo lớp, giao quiz trước và sau khi học, rồi theo dõi báo cáo theo nhóm.",
    detail: "Dùng lựa chọn trong game để thảo luận với cả lớp về tiết kiệm và giữ lời hẹn.",
  },
  {
    id: "learner", icon: Gamepad2, label: "Học sinh",
    title: "Vào chơi nhanh, không cần email",
    description: "Đăng nhập bằng mã truy cập và PIN để bắt đầu kỳ nghỉ hè cùng Bé, Minh và Nam.",
    detail: "Tự do thử, sai và nhìn thấy hệ quả của mỗi lựa chọn.",
  },
];

const milestones = [
  ["Ngày 1–3", "Những đồng xu đầu tiên", "Bé phụ quán để kiếm tiền, cân nhắc chuyện mua nước cho bạn và tìm cách xử lý chiếc túi bị hỏng.", "/images/home-new/day-01-packing.webp", "lime"],
  ["Ngày 4–8", "Lời hứa và tiền của người khác", "Bé học cách giữ lời hẹn trả tiền và xử lý khi nhận nhầm tiền thừa.", "/images/home-new/day-04.webp", "amber"],
  ["Ngày 9–13", "Cân nhắc trước khi quyết định", "Bé gặp món đồ đang thịnh hành, giá thay đổi và một lời rao giá rẻ.", "/images/home-new/day-10.webp", "coral"],
  ["Ngày 14", "Ngày hội ở nhà văn hóa", "Bé đến ngày hội và đứng trước quyết định về món đồ mình đã dành tiền để mua.", "/images/home-new/day-14-festival.webp", "sky"],
];

const steps = [
  { icon: UserRoundPlus, title: "Tạo tài khoản", text: "Phụ huynh hoặc giáo viên đăng ký." },
  { icon: Users, title: "Mở slot cho trẻ", text: "Tạo hồ sơ hoặc nhóm học phù hợp." },
  { icon: KeyRound, title: "Vào bằng mã + PIN", text: "Trẻ không cần email hay mật khẩu." },
  { icon: BarChart3, title: "Xem báo cáo", text: "Theo dõi tiến độ sau mỗi chặng." },
];

const reportMetrics = [
  ["Hoàn thành nội dung", "80%"], ["Độ chính xác bài tập", "76%"],
  ["Thời gian học", "65%"], ["Duy trì học tập", "71%"], ["Ngày chơi hoàn thành", "75%"],
];

function Brand() {
  return <a href="#top" className="home-brand" aria-label="FinTeen - Trang chủ"><img src="/brand/finteen-logo-v2.webp" alt="FinTeen" /></a>;
}

function JourneyPreview() {
  return (
    <section id="hanh-trinh" className="home-journey home-section">
      <div className="home-shell">
        <div className="home-section-heading home-section-heading--journey home-knowledge-heading">
          <div>
            <h2>Hành trình 14 ngày</h2>
            <p>Theo chân Bé từ những đồng xu đầu tiên đến ngày hội ở nhà văn hóa.</p>
          </div>
        </div>
        <div className="home-journey__path">
          {milestones.map(([days, title, description, image, tone]) => (
            <article key={days} className={`home-chapter home-chapter--${tone}`}>
              <div className="home-chapter__image">
                <img src={image} alt="" loading="lazy" decoding="async" />
              </div>
              <div className="home-chapter__copy">
                <p className="home-chapter__topic">{days}</p>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Homepage() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!window.location.hash) return;
    const target = document.querySelector(window.location.hash);
    if (target) requestAnimationFrame(() => target.scrollIntoView());
  }, []);

  return (
    <div id="top" className="public-home home-v2">
      <header className="home-header">
        <div className="home-shell home-header__inner">
          <Brand />
          <nav className="home-nav" aria-label="Điều hướng chính">
            <a href="#danh-cho-ai">Dành cho ai</a><a href="#hanh-trinh">Hành trình 14 ngày</a><a href="#bao-cao">Báo cáo</a>
          </nav>
          <div className="home-header__actions">
            <button className="home-link-button" onClick={() => navigate("/login")}>Đăng nhập</button>
            <button className="home-solid-button home-solid-button--compact" onClick={() => navigate("/register")}>Bắt đầu</button>
          </div>
          <button className="home-menu-button" onClick={() => setMenuOpen((value) => !value)} aria-label={menuOpen ? "Đóng menu" : "Mở menu"} aria-expanded={menuOpen}>
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
        {menuOpen && (
          <nav className="home-mobile-nav" aria-label="Điều hướng trên điện thoại">
            <a href="#danh-cho-ai" onClick={() => setMenuOpen(false)}>Dành cho ai</a>
            <a href="#hanh-trinh" onClick={() => setMenuOpen(false)}>Hành trình 14 ngày</a>
            <a href="#bao-cao" onClick={() => setMenuOpen(false)}>Báo cáo</a>
            <button onClick={() => navigate("/login")}>Đăng nhập</button>
            <button className="home-solid-button" onClick={() => navigate("/register")}>Bắt đầu</button>
          </nav>
        )}
      </header>

      <main>
        <section className="home-hero">
          <div className="home-shell home-hero__grid">
            <div className="home-hero__copy">
              <h1>Cùng Bé dành tiền cho món đồ yêu thích</h1>
              <p>Qua 14 ngày chơi trong kỳ nghỉ hè, trẻ 8–12 tuổi sẽ cùng Bé kiếm những đồng xu đầu tiên và quyết định khi nào nên tiêu, để dành hay cho bạn mượn.</p>
              <div className="home-action-row">
                <button className="home-solid-button" onClick={() => navigate("/register")}>Bắt đầu <ArrowRight /></button>
                <button className="home-outline-button" onClick={() => navigate("/demo")}><Play /> Chơi thử ngày đầu</button>
              </div>
              <div className="home-hero__trust"><span><Check /> Nội dung tiếng Việt</span><span><Check /> Trẻ không cần email</span></div>
            </div>
            <div className="home-hero__visual" aria-label="Minh họa hành trình học FinTeen">
              <div className="home-hero__map-frame">
                <img src="/images/home-new/hero-13-day-journey.webp" alt="Ba bạn nhỏ bắt đầu hành trình tài chính 14 ngày" fetchPriority="high" decoding="async" width="1680" height="945" />
                <div className="home-map-route" aria-hidden="true"><span /><span /><span /></div>
              </div>
              <div className="home-hero__scene-frame"><img src="/images/home-new/friends-budget-choice.webp" alt="Ba bạn cùng thảo luận cách chia tiền hợp lý" /></div>
            </div>
          </div>
          <div className="home-landscape" aria-hidden="true" />
        </section>

        <JourneyPreview />

        <section id="danh-cho-ai" className="home-audience home-section">
          <div className="home-shell">
            <div className="home-section-heading home-section-heading--center"><h2>Mỗi người một trải nghiệm rõ ràng</h2><p>Người lớn quản lý và đồng hành. Teen tập trung vào hành trình của mình.</p></div>
            <div className="home-audience__gallery">
              <img src="/images/home-new/family-savings-plan.webp" alt="Bé chia sẻ kế hoạch tiết kiệm với mẹ" loading="lazy" decoding="async" />
              <img src="/images/home-new/friends-budget-choice.webp" alt="Ba bạn cùng bàn cách chia tiền" loading="lazy" decoding="async" />
            </div>
            <div className="home-audience__cards">
              {audiences.map(({ id, icon: Icon, label, title, description, detail }) => (
                <article key={id} className="home-audience__card">
                  <p className="home-audience__label"><Icon aria-hidden="true" /> {label}</p>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <p className="home-audience__detail"><ShieldCheck aria-hidden="true" /><span>{detail}</span></p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="cach-hoat-dong" className="home-process home-section">
          <div className="home-shell">
            <div className="home-section-heading"><h2>Bắt đầu chỉ trong vài bước</h2><p>Người lớn thiết lập một lần. Trẻ có thể bắt đầu hành trình ngay trên trình duyệt.</p></div>
            <ol className="home-process__steps">
              {steps.map(({ icon: Icon, title, text }, index) => <li key={title}><span className="home-process__number">{index + 1}</span><span className="home-process__icon"><Icon /></span><h3>{title}</h3><p>{text}</p></li>)}
            </ol>
          </div>
        </section>

        <section id="bao-cao" className="home-report home-section">
          <div className="home-shell">
            <div className="home-section-heading home-section-heading--report"><h2>Biết trẻ đang hiểu gì — và cần hỗ trợ ở đâu.</h2><p>Báo cáo minh họa từ dữ liệu học tập trong FinTeen.</p></div>
            <div className="home-report__layout">
              <div className="home-report-ui" aria-label="Minh họa báo cáo học tập">
                <div className="home-report-ui__sidebar"><img src="/brand/finteen-logo-v2.webp" alt="" /><span>Trang chủ</span><strong><BarChart3 /> Báo cáo</strong><span>Học sinh</span></div>
                <div className="home-report-ui__main">
                  <div className="home-report-ui__topline"><div><small>Báo cáo</small><strong>Tổng quan tiến độ</strong></div><span>Minh họa</span></div>
                  <div className="home-report-ui__grid">
                    <div className="home-report-ui__metrics"><h3>5 chỉ số theo dõi</h3>{reportMetrics.map(([label, value]) => <div className="home-metric" key={label}><span>{label}</span><div><i style={{ width: value }} /></div><strong>{value}</strong></div>)}</div>
                    <div className="home-report-ui__knowledge">
                      <h3>Mức độ nắm khái niệm</h3><div className="home-knowledge-row"><span>Lập ngân sách</span><strong>Vững</strong></div><div className="home-knowledge-row"><span>Tiết kiệm</span><strong>Khá</strong></div><div className="home-knowledge-row"><span>Chi tiêu hợp lý</span><em>Đang học</em></div>
                      <div className="home-report-ui__review"><ClipboardCheck /><div><strong>Xem lại câu trả lời sai</strong><span>Biết điểm nào cần giải thích thêm</span></div></div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="home-report__benefits">
                <article><BarChart3 /><div><h3>Theo dõi 5 chỉ số</h3><p>Nắm nhanh tiến độ và thói quen học tập.</p></div></article>
                <article><BookOpenCheck /><div><h3>Xem mức độ nắm khái niệm</h3><p>Biết nội dung nào đã vững hoặc đang học.</p></div></article>
                <article><ClipboardCheck /><div><h3>Nhận biết câu trả lời sai</h3><p>Hỗ trợ đúng chỗ thay vì đoán điều trẻ chưa hiểu.</p></div></article>
              </div>
            </div>
          </div>
        </section>

        <section className="home-final-cta">
          <div className="home-shell home-final-cta__inner">
            <div><CircleDollarSign /><h2>Cùng teen bắt đầu hành trình tài chính đầu tiên.</h2></div>
            <div className="home-action-row"><button className="home-lime-button" onClick={() => navigate("/register")}>Bắt đầu cho gia đình <ArrowRight /></button><button className="home-white-button" onClick={() => navigate("/register")}><GraduationCap /> Dành cho giáo viên</button></div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
