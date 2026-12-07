import { canEdit, canManage, canWriteLibrary } from './permissions.js'

// Mô tả viết cho người soạn nội dung: màn này để làm gì, bằng lời thường.
export function getStudioMenu(actor) {
  const roles = actor?.roles || []
  if (!roles.some(role => ['ADMIN', 'GAME_EDITOR', 'GAME_REVIEWER', 'GAME_MANAGER'].includes(role))) return []
  const edit = canEdit(actor)
  const manage = canManage(actor)
  const review = roles.includes('ADMIN') || roles.includes('GAME_REVIEWER')
  const writeLibrary = canWriteLibrary(actor)
  const items = [
    ...(review ? [{ path: '/internal/reviews', title: 'Chờ duyệt', icon: 'review', description: 'Chương người khác gửi lên. Chơi thử, rồi chấm Đạt hoặc Trả về kèm góp ý cho người soạn.' }] : []),
    { path: '/internal/chapters', title: 'Chương', readOnly: !edit, icon: 'chapter', description: edit ? 'Soạn, duyệt và theo dõi các chương trong game.' : 'Xem các chương và trạng thái phát hành.' },
    ...(manage ? [{ path: '/internal/releases', title: 'Phát hành', icon: 'release', description: 'Đưa các chương đã duyệt vào game. Số bản do hệ thống tự tính.' }] : []),
    ...(manage || review ? [{ path: '/internal/history', title: 'Lịch sử phiên bản', readOnly: !manage, icon: 'history', description: manage ? 'Các bản đã phát hành. Chọn bản game đang dùng, hoặc thu hồi bản có lỗi.' : 'Các bản đã phát hành và bản nào đang chạy trong game.' }] : []),
    { path: '/internal/assets', title: 'Kho tài nguyên', readOnly: !writeLibrary, icon: 'asset', group: 'library', description: writeLibrary ? 'Quản lý ảnh và âm thanh dùng trong các chương. Đặt tên theo nội dung để dễ tìm kiếm.' : 'Tra cứu hình ảnh, nghe âm thanh và sao chép mã tài nguyên dùng trong các chương.' },
    { path: '/internal/archive', title: 'Sắp cất đi', icon: 'archive', group: 'library', description: 'Tệp và bản phát hành không còn chương nào dùng. Bấm Giữ lại nếu vẫn cần, nếu không hệ thống sẽ cất đi khi hết hạn.' },
    { path: '/internal/questions', title: 'Kho câu hỏi', readOnly: !writeLibrary, icon: 'question', group: 'library', description: writeLibrary ? 'Câu hỏi trắc nghiệm cho bài kiểm tra. Thêm, sửa, ngừng dùng hoặc khôi phục câu hỏi.' : 'Tra cứu nội dung câu hỏi và đáp án để đối chiếu khi duyệt chương.' },
  ]
  const order = manage && !edit && !review
    ? ['release', 'history', 'chapter', 'asset', 'archive', 'question']
    : ['review', 'chapter', 'release', 'history', 'asset', 'archive', 'question']
  return items.sort((a, b) => order.indexOf(a.icon) - order.indexOf(b.icon))
}
