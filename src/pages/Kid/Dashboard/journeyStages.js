export const milestones = [
  { first: 1, last: 3, title: "Những đồng xu đầu tiên", image: "day-01-packing.png", description: "Cùng Bé phụ quán, kiếm tiền công và cân nhắc trước khi tiêu xu." },
  { first: 4, last: 8, title: "Lời hứa và tiền của người khác", image: "day-04.png", description: "Giữ lời hẹn trả tiền và xử lý khi nhận nhầm tiền thừa." },
  { first: 9, last: 13, title: "Cân nhắc trước khi quyết định", image: "day-10.png", description: "Cân nhắc giá tiền, món đồ đang thịnh hành và những lời rao giá rẻ." },
  { first: 14, last: 14, title: "Ngày hội ở nhà văn hóa", image: "day-14-festival.png", description: "Cùng Bé quyết định sẽ làm gì với số xu đã dành dụm." },
].map(stage => ({
  ...stage,
  days: stage.first === stage.last ? `Ngày ${stage.first}` : `Ngày ${stage.first}–${stage.last}`,
}));
