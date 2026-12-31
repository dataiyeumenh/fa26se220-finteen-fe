export function slotUpdateMessage(slot, displayName, pin, goalName) {
  const changes = [];
  if (displayName.trim() !== slot.displayName) changes.push("tên hiển thị");
  if (goalName != null && goalName.trim() !== slot.goalName) changes.push("món mục tiêu");
  if (pin) changes.push("mã PIN");
  if (!changes.length) return "Thông tin hồ sơ không thay đổi.";
  const fields = new Intl.ListFormat("vi").format(changes);
  return "Đã cập nhật " + fields + ".";
}
