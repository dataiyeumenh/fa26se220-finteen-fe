import { SCENE_DEFAULTS } from './authoringModel.js';

export const BEHAVIOR_SECTIONS = [
  { key: 'setFlags', title: 'Ghi nhớ việc trẻ đã làm', help: 'Khi trẻ bấm Tiếp tục, ghi nhận một việc đã hoàn thành. Cảnh rẽ nhánh có thể dựa vào việc này để chọn cảnh tiếp theo.', example: 'Ví dụ: đi tiếp ở đây → ghi nhớ “Đã tìm hiểu công việc” → cảnh rẽ nhánh cho trẻ đi tiếp thay vì yêu cầu xem lại.', next: true },
  { key: 'effects', title: 'Cộng hoặc trừ điểm khi đi tiếp', help: 'Khi trẻ bấm Tiếp tục, thay đổi các chỉ số bạn chọn, như Tiết kiệm hoặc Rủi ro. Game hiện thay đổi để trẻ xác nhận.', example: 'Ví dụ: đi tiếp ở đây → Tiết kiệm tăng 5 điểm, Rủi ro giảm 2 điểm.', next: true },
  { key: 'requiredInspections', title: 'Bắt buộc xem thông tin trước khi đi tiếp', help: 'Ẩn nút Tiếp tục cho đến khi trẻ đã mở đủ các nội dung bạn chọn bên dưới.', example: 'Ví dụ: mở “Bảng so sánh ba việc” → đọc và đóng → nút Tiếp tục mới xuất hiện.', next: true },
  { key: 'reviewAction', title: 'Cho trẻ quay lại xem dữ kiện', help: 'Hiện một nút quay lại khi có câu trả lời đang bị khóa. Chọn cảnh chứa dữ kiện giúp trẻ trả lời.', example: 'Ví dụ: nút “Xem lại bảng so sánh” mở lại cảnh giới thiệu công việc.', choice: true },
  { key: 'choiceGroup', title: 'Gộp các câu hỏi vào cùng một quyết định', help: 'Dùng khi nhiều cảnh hỏi lại cùng một quyết định. Game giữ câu trả lời cuối trong nhóm để xét điều kiện và báo cáo.', example: 'Nếu các câu hỏi độc lập, hãy để mỗi cảnh là một quyết định riêng.', choice: true, special: true },
  { key: 'knowledgeUnits', title: 'Gắn kiến thức cho báo cáo học tập', help: 'Gắn cảnh với các mục kiến thức của chương để theo dõi nội dung trẻ đã tiếp cận.', example: 'Chọn mã đã dùng trong chương để báo cáo tổng hợp đúng cùng một mục.', special: true },
  { key: 'activity', title: 'Chọn bài suy ngẫm', help: 'Chọn mẫu câu hỏi trẻ sẽ trả lời ở cảnh suy ngẫm. Cách chấm của từng mẫu do game quy định.', example: 'Mẫu 1: nhìn lại lý do chọn. Mẫu 2: viết việc sẽ làm và thời hạn.', reflection: true, special: true },
  { key: 'completionOption', title: 'Sau khi trẻ nộp bài suy ngẫm', help: 'Chọn cảnh tiếp theo và việc cần ghi nhớ khi trẻ nộp bài. Điểm suy ngẫm được game tự tính.', example: 'Ví dụ: ghi nhớ “Đã suy ngẫm”, rồi mở cảnh kết chương.', reflection: true, special: true },
  { key: 'planSummary', title: 'Hiện bản tóm tắt kế hoạch', help: 'Hiện một khung kế hoạch trong cảnh lời thoại. Mỗi trường hợp có thể dùng một dấu ghi nhớ để chọn nội dung phù hợp.', example: 'Ví dụ: trẻ đã xác minh nguồn tiền thì hiện kế hoạch đủ học phí.', plan: true, special: true },
  { key: 'marketText', title: 'Đổi lời thoại theo thị trường', help: 'Dùng ở Chương 8: hiện lời thoại khác nhau khi thị trường tăng, giảm hoặc đi ngang.', example: 'Chỉ sửa lời thoại; mục này không tự cộng hoặc trừ tiền.', market: true, special: true },
  { key: 'marketSettlement', title: 'Cập nhật tiền từ kết quả đầu tư', help: 'Dùng ở Chương 8: khi trẻ bấm Tiếp tục, game tính kết quả đầu tư rồi cập nhật ví một lần.', example: 'Chọn cảnh công bố kết quả đầu tư để bật mục này.', market: true, special: true },
  { key: 'rubric', title: 'Thông tin tiêu chí của bài suy ngẫm', help: 'Thông tin tiêu chí đã có trong dữ liệu cảnh. Mẫu suy ngẫm hiện tại vẫn dùng cách chấm được lập trình trong game.', example: 'Chỉnh mô tả này không thay đổi công thức chấm điểm.', reflection: true, special: true, existingOnly: true },
];

export function behaviorSections(scene, chapter = {}) {
  const choice = scene.type === 'choice' || Boolean(scene.options?.length);
  const next = !choice && !['activity', 'reflection', 'condition', 'conditional', 'ending'].includes(scene.type);
  const chapterId = chapter.metadata?.chapterId || chapter.id;
  return BEHAVIOR_SECTIONS.filter(item => Object.hasOwn(scene, item.key) || (!item.existingOnly &&
    (!item.next || next) && (!item.choice || choice) && (!item.reflection || ['activity', 'reflection'].includes(scene.type)) &&
    (!item.plan || (chapterId === 'CH05' && !choice && next)) && (!item.market || (chapterId === 'CH08' && next))));
}

export const behaviorValue = key => key === 'effects' || key === 'setFlags' ? {} : key === 'marketText' ? { up: '', down: '', flat: '' } : structuredClone(SCENE_DEFAULTS[key]);
export const readableKey = key => key.replaceAll('_', ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
