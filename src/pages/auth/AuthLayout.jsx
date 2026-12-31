import { Outlet, Link } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Gamepad2,
  Sprout,
  ArrowUpRight,
} from "lucide-react";
import { PublicBrand } from "@/components/public/PublicBrand";
import { Footer } from "@/components/shared/Footer";
import "@/components/public/public.css";

export function AuthLayout() {
  return (
    <div className="ft-public ft-auth-page">
      <header className="ft-auth-header">
        <Link to="/" className="ft-back-link">
          <ArrowLeft size={17} aria-hidden="true" /> Về trang chủ
        </Link>
        <PublicBrand />
      </header>
      <main className="ft-auth-center">
        <aside className="ft-auth-story" aria-label="Khám phá FinTeen">
          <span className="ft-story-kicker">
            <Sprout size={17} aria-hidden="true" /> LỚN LÊN CÙNG FINTEEN
          </span>
          <h2>
            Hiểu tiền hôm nay.
            <br />
            <span>Tự tin ngày mai.</span>
          </h2>
          <p>
            Cùng Bé kiếm những đồng xu đầu tiên và dành tiền cho món đồ yêu thích trong kỳ nghỉ hè.
          </p>
          <div className="ft-story-preview">
            <img
              src="/images/home-new/auth-savings-window.webp"
              alt="Bé bỏ xu vào hộp tiết kiệm bên cửa sổ"
              width="1672"
              height="941"
            />
            <div className="ft-story-caption">
              <span>
                <small>HÀNH TRÌNH CỦA BẠN</small>
                <strong>Bắt đầu từ những điều nhỏ</strong>
              </span>
              <span className="ft-story-arrow" aria-hidden="true">
                <ArrowUpRight size={22} />
              </span>
            </div>
          </div>
          <div className="ft-story-details">
            <span>
              <BookOpen size={19} aria-hidden="true" />
              <span>
                <strong>14 ngày chơi</strong>
                <small>Từ những đồng xu đầu tiên đến ngày hội</small>
              </span>
            </span>
            <span>
              <Gamepad2 size={20} aria-hidden="true" />
              <span>
                <strong>Học qua trò chơi</strong>
                <small>Khám phá từ mỗi lựa chọn</small>
              </span>
            </span>
          </div>
        </aside>
        <div className="ft-auth-form-side">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}
