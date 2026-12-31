export const milestones = [
  { first: 1, last: 3, title: "Người lạ cho tiền", image: "/images/home-new/day-01-packing.webp", map: "/images/map/summer-lane.webp" },
  { first: 4, last: 7, title: "Vào nhóm", image: "/images/home-new/day-04.webp", map: "/images/map/summer-park.webp" },
  { first: 8, last: 11, title: "Tiền của ai", image: "/images/home-new/day-10.webp", map: "/images/map/summer-market.webp" },
  { first: 12, last: 14, title: "Ngày hội", image: "/images/home-new/day-14-festival.webp", map: "/images/map/summer-festival.webp" },
].map(stage => ({
  ...stage,
  days: stage.first === stage.last ? `Ngày ${stage.first}` : `Ngày ${stage.first}–${stage.last}`,
}));
