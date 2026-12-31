import "./journey-celebration.css";

export default function JourneyCelebration({ finished }) {
  const artwork = finished ? "/images/map/award-trophy.webp" : "/images/map/award-festival.webp";
  return <div className="journey-celebration" role="status">
    <div className="journey-confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => <i key={i} style={{
        left: (i * 37 % 100) + "%",
        animationDelay: (i % 9) * 0.13 + "s",
        animationDuration: (2.6 + i % 5 * 0.31) + "s",
      }} />)}
    </div>
    <div className="journey-award">
      <img className="journey-award-seal" src={artwork} alt="" />
      <div className="journey-award-title">
        {finished ? "14 / 14 ngày" : "Chặng 4 · Ngày hội"}
      </div>
      <h2>{finished ? "Chúc mừng em đã hoàn thành 14 ngày!" : "Chúc mừng em đã vào chặng cuối!"}</h2>
    </div>
  </div>;
}
