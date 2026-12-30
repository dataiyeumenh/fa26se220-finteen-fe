export const milestones = [
  { first: 1, last: 3, title: "Người lạ cho tiền", image: "day-01-packing.png" },
  { first: 4, last: 7, title: "Vào nhóm", image: "day-04.png" },
  { first: 8, last: 11, title: "Tiền của ai", image: "day-10.png" },
  { first: 12, last: 14, title: "Ngày hội", image: "day-14-festival.png" },
].map(stage => ({
  ...stage,
  days: stage.first === stage.last ? `Ngày ${stage.first}` : `Ngày ${stage.first}–${stage.last}`,
}));
