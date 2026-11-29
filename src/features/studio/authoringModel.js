// Defaults for the content structures understood by the learner player.
let sequence = 0;
export const authoringId = (prefix = 'item') => `${prefix}_${Date.now().toString(36)}_${++sequence}`;
export const authoringKey = text => /^[A-Za-z][A-Za-z0-9_:-]*$/.test(text.trim()) ? text.trim() : text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

export function remapOwnedIds(source, id = authoringId('scene')) {
  const copy = structuredClone(source);
  const ids = new Map([[source.id, id]]);
  source.options?.forEach((option, index) => { if (option.id) ids.set(option.id, `${id}_OPT${index + 1}`); });
  if (source.inspect?.id) ids.set(source.inspect.id, `${id}_INS`);
  if (source.game?.id) ids.set(source.game.id, `${id}_GAME`);
  if (source.choiceGroup) ids.set(source.choiceGroup, id);
  const collect = node => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.id === 'string' && !ids.has(node.id)) ids.set(node.id, authoringId('item'));
    if (typeof node.choiceGroup === 'string' && !ids.has(node.choiceGroup)) ids.set(node.choiceGroup, authoringId('group'));
    Object.entries(node).forEach(([key, value]) => { if (key !== 'variants') collect(value); });
  };
  collect(copy);
  const refs = new Set(['id', 'choiceGroup', 'nextSceneId', 'onPassSceneId', 'onFailSceneId', 'ifTrueSceneId', 'ifFalseSceneId', 'targetSceneId', 'correctId', 'answer', 'value', 'eq', 'gameId', 'itemId', 'groupId', 'planResultFrom', 'requiredInspections', 'priorityOrder', 'in']);
  const walk = (node, key) => {
    if (typeof node === 'string') {
      if (key === 'var') for (const prefix of ['inspected:', 'choice:']) if (node.startsWith(prefix) && ids.has(node.slice(prefix.length))) return prefix + ids.get(node.slice(prefix.length));
      return refs.has(key) && ids.has(node) ? ids.get(node) : node;
    }
    if (Array.isArray(node)) return node.map(value => walk(value, key));
    if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([field, value]) => [field, walk(value, field)]));
    return node;
  };
  return walk(copy);
}

export const LABELS = {
  title: 'Tiêu đề', text: 'Nội dung', prompt: 'Câu hỏi chính', label: 'Tên hiển thị', description: 'Mô tả', image: 'Ảnh', src: 'Ảnh', popupImage: 'Ảnh mở ra',
  buttonText: 'Chữ trên nút', dataText: 'Thông tin khi mở', caption: 'Chú thích', id: 'Mã định danh', kind: 'Loại trò chơi', config: 'Nội dung màn chơi',
  inspect: 'Nội dung mở khi bấm', options: 'Các lựa chọn', cards: 'Các thẻ thông tin', popupImages: 'Bộ ảnh', items: 'Các mục', contacts: 'Danh bạ', facts: 'Các dữ kiện',
  sections: 'Các phần', shared: 'Thông tin chung', reference: 'Tài liệu đối chiếu', cashflows: 'Các tình huống dòng tiền', income: 'Thu nhập', essentials: 'Chi sinh hoạt', repayment: 'Tiền trả mỗi kỳ',
  initialMoney: 'Số tiền ban đầu', initialStats: 'Chỉ số ban đầu', metadata: 'Thiết lập chương', goalDescription: 'Mục tiêu chương', targetAge: 'Tuổi tham khảo',
  chapterId: 'Chương sử dụng luật chơi', lockDecisions: 'Giữ quyết định sau khi chọn', preserveFirstChoiceStats: 'Giữ chỉ số của lần chọn đầu', projectionOnly: 'Chỉ mô phỏng kế hoạch', persistProgress: 'Lưu tiến trình',
  knowledgeUnits: 'Mã kiến thức', coreKnowledgeUnits: 'Kiến thức trọng tâm', allKnowledgeUnits: 'Toàn bộ mã kiến thức', reservedMoney: 'Tiền cần giữ', firstYearBudget: 'Ngân sách năm đầu',
  setFlags: 'Ghi nhận hành động', flag: 'Hành động được ghi nhận', effects: 'Thay đổi khi hoàn thành cảnh', deltaStats: 'Thay đổi chỉ số', moneyEvents: 'Các khoản thu / chi',
  evidenceScores: 'Điểm đánh giá I / C / P', reflectionScore: 'Điểm suy ngẫm', reflectionEvidenceScores: 'Điểm suy ngẫm I / C / P', choiceGroup: 'Nhóm quyết định', deferLedger: 'Chờ xác nhận trước khi chốt kết quả',
  requiredInspections: 'Nội dung bắt buộc phải xem', autoNextSceneOnClose: 'Đóng thông tin thì tự sang cảnh tiếp', reviewAction: 'Nút quay lại xem dữ kiện', targetSceneId: 'Cảnh mở lại', nextSceneId: 'Cảnh tiếp theo', onPassSceneId: 'Cảnh sau khi hoàn thành',
  layout: 'Cách trình bày', hotspot: 'Vùng bấm trên ảnh nền', x: 'Vị trí ngang (%)', y: 'Vị trí dọc (%)', width: 'Chiều rộng (%)', height: 'Chiều cao (%)',
  activity: 'Dạng bài suy ngẫm', completionOption: 'Khi hoàn thành suy ngẫm', rubric: 'Tiêu chí đánh giá', planSummary: 'Tóm tắt kế hoạch', planResultFrom: 'Lấy kế hoạch từ màn chơi',
  marketText: 'Lời thoại theo thị trường', marketSettlement: 'Chốt kết quả đầu tư ở cảnh này',
  endingRules: 'Các kết thúc', endings: 'Nội dung từng kết thúc', priorityOrder: 'Thứ tự xét kết thúc', condition: 'Điều kiện', fallback: 'Kết thúc dự phòng', storyText: 'Lời kết', characterSprite: 'Ảnh nhân vật',
  endingReport: 'Báo cáo cuối chương', weights: 'Trọng số chấm', choices: 'Lựa chọn', miniGame: 'Mini-game', reflection: 'Suy ngẫm', bands: 'Các mức kết quả', min: 'Từ mức điểm',
  achieved: 'Những việc đã làm được', practice: 'Nội dung cần luyện', nextStep: 'Bước tiếp theo', when: 'Điều kiện hiển thị', requiredGameIds: 'Các trò chơi cần hoàn thành',
  choiceGroupMaxima: 'Điểm tối đa mỗi nhóm quyết định', maxChoiceScore: 'Điểm lựa chọn tối đa', miniGameLabel: 'Tên phần thực hành', miniGameMax: 'Điểm thực hành tối đa', reviewSceneId: 'Cảnh xem lại',
  onComplete: 'Khi hoàn thành trò chơi', grade: 'Cách chấm câu này', rule: 'Quy tắc đáp án', eq: 'Bằng', in: 'Một trong các đáp án', correctId: 'Đáp án đúng', category: 'Giỏ đúng', answer: 'Đáp án',
  questions: 'Câu hỏi', rounds: 'Các vòng chơi', tasks: 'Nhiệm vụ', steps: 'Các bước', texts: 'Chữ trên màn chơi', zones: 'Các giỏ', titleText: 'Tiêu đề',
  note: 'Ghi chú', message: 'Tin nhắn', sender: 'Người gửi', senderNote: 'Thông tin người gửi', context: 'Bối cảnh', name: 'Tên', detail: 'Chi tiết',
  eyebrow: 'Dòng mở đầu', subtitle: 'Hướng dẫn', heading: 'Tiêu đề màn chơi', subheading: 'Giới thiệu', explanation: 'Giải thích', feedback: 'Phản hồi', hint: 'Gợi ý',
  amount: 'Số tiền', type: 'Cách xử lý', date: 'Ngày', source: 'Nguồn', values: 'Các giá trị', cases: 'Các trường hợp', provider: 'Kiểm tra nguồn cung cấp', yes: 'Khi đã làm', no: 'Khi chưa làm',
  reviewOnly: 'Chỉ xem lại', takeaway: 'Nhận xét', mode: 'Màn chơi', SAVING: 'Tiết kiệm', HAPPINESS: 'Hài lòng', RISK: 'Rủi ro', GOAL: 'Mục tiêu', WEALTH: 'Tài sản',
  I: 'Tìm hiểu thông tin (I)', C: 'So sánh (C)', P: 'Lập kế hoạch (P)', minMoney: 'Số tiền tối thiểu', flags: 'Các hành động cần có', inspected: 'Các thẻ cần xem', requires: 'Yêu cầu trước khi chọn', lockedReason: 'Lời nhắn khi chưa được chọn',
  all: 'Phải đúng tất cả', any: 'Đúng ít nhất một yêu cầu', input: 'Phần trả lời cần chấm', field: 'Trường cần kiểm tra', max: 'Không quá', has: 'Có các mục', sets: 'Các bộ đáp án đúng', at: 'Vị trí đúng', sumOf: 'Tính tổng', from: 'Nhóm dữ liệu tính tổng', concept: 'Mã kiến thức chấm', part: 'Phần chơi', round: 'Vòng',
  up: 'Khi thị trường tăng', down: 'Khi thị trường giảm', flat: 'Khi thị trường đi ngang',
  sprites: 'Thư viện nhân vật và nét mặt',
  instruction: 'Hướng dẫn', intro: 'Giới thiệu', submit: 'Nút xác nhận', finish: 'Nút hoàn thành', correct: 'Khi trả lời đúng', incorrect: 'Khi trả lời sai', review: 'Xem lại', submitted: 'Sau khi xác nhận',
  price: 'Giá', value: 'Giá trị', installment: 'Trả góp mỗi kỳ', principal: 'Số tiền gốc', periods: 'Số kỳ', upfront: 'Trả trước', intervalMonths: 'Số tháng mỗi kỳ',
  heroImage: 'Ảnh giới thiệu', reviewImage: 'Ảnh kết quả', picture: 'Ảnh vòng chơi', icon: 'Biểu tượng', question: 'Câu hỏi', summary: 'Tóm tắt',
  budget: 'Ngân sách', targetAmount: 'Số tiền mục tiêu', weeklyLimit: 'Giới hạn giờ mỗi tuần', hours: 'Số giờ', jobs: 'Các công việc', phones: 'Các điện thoại', offers: 'Các lời mời vay',
  timeLimitSeconds: 'Thời gian giới hạn (giây)', durationSeconds: 'Thời lượng (giây)', passScore: 'Điểm cần đạt', passMinScore: 'Điểm tối thiểu', maxScore: 'Điểm tối đa',
  draggables: 'Các thẻ có thể kéo', dropZones: 'Các vùng thả', expenses: 'Các khoản chi', goal: 'Mục tiêu', goals: 'Các mục tiêu', budgetNote: 'Ghi chú ngân sách',
  months: 'Các tháng', years: 'Các năm', yearCount: 'Số năm', ratePercent: 'Lãi suất (%)', timeline: 'Dữ liệu dòng thời gian',
  portfolio: 'Màn phân bổ đầu tư', claims: 'Màn kiểm tra quảng cáo', planner: 'Màn lập kế hoạch', startingAmount: 'Số tiền khởi đầu', totalPoints: 'Tổng điểm phân bổ', pointValue: 'Giá trị mỗi điểm',
  assets: 'Các loại tài sản', cash: 'Tiền mặt', bonds: 'Trái phiếu', equity: 'Cổ phiếu', courseCost: 'Chi phí khóa học', market: 'Diễn biến thị trường',
  projectionFlags: 'Tên kết quả ghi nhận từ kế hoạch', feasible: 'Kế hoạch khả thi', yearSavings: 'Tổng tiết kiệm dự kiến năm', settlement: 'Cách chốt kết quả', resultFrom: 'Lấy kết quả từ',
  requiredItemId: 'Mục bắt buộc', minItems: 'Số mục tối thiểu', warrantyMonths: 'Bảo hành (tháng)', firstYearCost: 'Chi phí năm đầu', interestRate: 'Lãi suất', interest: 'Tiền lãi',
  correctPayment: 'Phương án thanh toán đúng', requiredDocuments: 'Các giấy tờ cần có', documents: 'Các giấy tờ', payments: 'Các cách thanh toán', paymentQuestion: 'Câu hỏi thanh toán', documentQuestion: 'Câu hỏi giấy tờ',
};
export const fieldLabel = key => LABELS[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ');
export const NEW_ITEMS = {
  popupImages: () => ({ src: '', caption: 'Ảnh mới', description: '' }),
  cards: () => ({ id: authoringId('card'), label: 'Thẻ mới', image: '', text: '' }),
  options: () => ({ id: authoringId('option'), text: 'Lựa chọn mới', nextSceneId: null }),
  contacts: () => ({ id: authoringId('contact'), name: 'Liên hệ mới', detail: '' }),
  sections: () => ({ label: 'Mục mới', items: ['Thông tin mới'] }),
  facts: () => ['Tên dữ kiện', 'Giá trị'],
  cashflows: () => ({ id: authoringId('flow'), label: 'Tháng mới', income: 3000000, essentials: 2000000, repayment: 550000 }),
  endings: () => ({ id: authoringId('ending'), title: 'Kết thúc mới', storyText: '', condition: { all: [] }, fallback: false }),
  bands: () => ({ min: 0, label: 'Mức mới' }), achieved: () => ({ text: '' }), practice: () => ({ text: '' }),
  cases: () => ({ flag: '', text: '', values: {} }), moneyEvents: () => ({ id: authoringId('money'), amount: 0, description: '' }),
  all: () => ({ input: '', eq: '' }), any: () => ({ input: '', eq: '' }), sets: () => [],
  questions: () => ({ id: authoringId('question'), prompt: 'Câu hỏi mới', options: [{ id: 'a', text: 'Phương án A' }, { id: 'b', text: 'Phương án B' }], correctId: 'a', grade: { rule: { eq: 'a' } } }),
};
export const INSPECT_DEFAULTS = {
  buttonText: 'Xem thông tin', dataText: '', popupImage: '', popupImages: [], cards: [], shared: { label: 'Thông tin chung', items: [] },
  reference: { label: 'Tài liệu đối chiếu', image: '', text: '' }, cashflows: [], layout: 'cards', planResultFrom: '',
  hotspot: { x: 20, y: 20, width: 30, height: 25 }, autoNextSceneOnClose: false, reviewOnly: false, setFlags: {},
  eyebrow: '', subtitle: '', takeaway: '', knowledgeUnits: [],
};
export const OPTION_DEFAULTS = {
  flag: '', setFlags: {}, evidenceScores: { I: 0, C: 0, P: 0 }, reflectionScore: 0, deltaStats: {}, moneyEvents: [], deferLedger: false,
  condition: { all: [] }, lockedReason: '', nextSceneId: null,
  requires: { minMoney: 0, flags: [], inspected: [], lockedReason: '' },
};
export const SCENE_DEFAULTS = {
  setFlags: {}, effects: { SAVING: 0, HAPPINESS: 0, RISK: 0, GOAL: 0, WEALTH: 0 }, requiredInspections: [], choiceGroup: '', knowledgeUnits: [],
  reviewAction: { label: 'Xem lại dữ kiện', targetSceneId: '' },
  activity: 'reflection1', completionOption: { nextSceneId: '', setFlags: {} }, rubric: {},
  planSummary: { title: 'Kế hoạch dự kiến', cases: [], provider: { flag: '', yes: '', no: '' }, note: { text: '', values: {} } },
  marketText: {}, marketSettlement: false,
};
export const CHAPTER_DEFAULTS = {
  title: '', initialMoney: 0, initialStats: { SAVING: 50, HAPPINESS: 50, RISK: 0, GOAL: 0, WEALTH: 0 }, sprites: {},
  metadata: { goalDescription: '', targetAge: 14, lockDecisions: false, preserveFirstChoiceStats: false, projectionOnly: false },
  endingRules: { priorityOrder: [], endings: [] },
  endingReport: { weights: { choices: 0.65, miniGame: 0.35, reflection: 0 }, choiceGroupMaxima: {}, maxChoiceScore: 0, requiredGameIds: [], miniGameLabel: 'Bài thực hành', miniGameMax: 10, bands: [{ min: 0, label: 'Cần luyện thêm' }], achieved: [], practice: [], nextStep: '' },
};
export const CHILD_DEFAULTS = {
  metadata: { chapterId: '', targetAge: 14, goalDescription: '', coreKnowledgeUnits: [], allKnowledgeUnits: [], reservedMoney: 0, firstYearBudget: 0, lockDecisions: false, preserveFirstChoiceStats: false, projectionOnly: false, persistProgress: true },
  cards: { label: '', image: '', text: '', note: '', sections: [], facts: [], contacts: [], sender: '', senderNote: '', message: '', context: '' },
  endings: { title: '', storyText: '', characterSprite: '', condition: { all: [] }, fallback: false },
  achieved: { text: '', when: '' }, practice: { text: '', when: '' },
  grade: { rule: { eq: '' }, concept: '', input: '', part: 0 },
  rule: { eq: '', in: [], all: [], any: [], input: '', field: '', min: 0, max: 0, has: [], sets: [], at: { item: '', in: [] }, sumOf: { from: '', field: '' } },
  options: { text: '', label: '', image: '', value: '', condition: { all: [] }, lockedReason: '' },
  questions: { prompt: '', text: '', image: '', explanation: '', options: [], grade: { rule: { eq: '' } }, correctId: '', answer: '' },
  items: { label: '', text: '', image: '', category: 'NEEDS', price: 0, amount: 0, value: 0, grade: { rule: { eq: '' } }, explanation: '' },
  tasks: { text: '', prompt: '', options: [], grade: { rule: { eq: '' } }, explanation: '' },
  completionOption: OPTION_DEFAULTS,
  requires: { minMoney: 0, flags: [], inspected: [], lockedReason: '', minFlexibleReserve: 0, reserveZoneId: '' },
  effects: { SAVING: 0, HAPPINESS: 0, RISK: 0, GOAL: 0, WEALTH: 0 },
  planSummary: SCENE_DEFAULTS.planSummary,
};

export function defaultListItem(key, list) {
  if (['options', 'questions', 'items', 'tasks', 'rounds'].includes(key) && list.length && typeof list[0] === 'object') return remapOwnedIds(list[0], authoringId(key));
  if (NEW_ITEMS[key]) return NEW_ITEMS[key]();
  if (!list.length) return '';
  const sample = list[0];
  return sample && typeof sample === 'object' ? remapOwnedIds(sample, authoringId(key)) : typeof sample === 'number' ? 0 : '';
}

export function normalizeEndings(value) {
  if (!value.endingRules) return value;
  const ids = value.endingRules.endings?.map(ending => ending.id) || [];
  const ordered = (value.endingRules.priorityOrder || []).filter(id => ids.includes(id));
  return { ...value, endingRules: { ...value.endingRules, priorityOrder: [...new Set([...ordered, ...ids])] } };
}

export function conditionForEditing(value, requires) {
  if (value && typeof value === 'object' && ('var' in value || 'all' in value || 'any' in value)) return structuredClone(value);
  if (value?.field && !value.check && !value.expression && !value.formula) return { var: value.field, op: value.operator === '=' ? '==' : value.operator || '==', value: value.value };
  if (requires) return { all: [
    ...(requires.minMoney != null ? [{ var: 'money', op: '>=', value: requires.minMoney }] : []),
    ...(requires.flags || []).map(flag => ({ var: `flag:${flag}`, op: '==', value: true })),
    ...(requires.inspected || []).map(id => ({ var: `inspected:${id}`, op: '==', value: true })),
  ] };
  if (!value || value.type === 'ALWAYS_UNLOCKED' || value === 'DEFAULT_FALLBACK') return { all: [] };
  return structuredClone(value);
}

export const INSPECT_PRESETS = [['image', 'Một ảnh và nội dung'], ['gallery', 'Bộ ảnh so sánh'], ['cards', 'Các thẻ thông tin'], ['phone', 'Tin nhắn và danh bạ điện thoại'], ['cashflows', 'Bảng dòng tiền'], ['plan', 'Kết quả từ màn lập kế hoạch']];
export function createInspectPreset(source, mode) {
  const next = structuredClone(source);
  for (const key of ['popupImage', 'popupImages', 'cards', 'shared', 'reference', 'cashflows', 'layout', 'planResultFrom']) delete next[key];
  if (mode === 'image') next.popupImage = '';
  else if (mode === 'gallery') next.popupImages = [NEW_ITEMS.popupImages()];
  else if (mode === 'cards') next.cards = [NEW_ITEMS.cards()];
  else if (mode === 'phone') { next.layout = 'phone'; next.cards = [{ id: authoringId('message'), label: 'Tin nhắn', sender: 'Người gửi', senderNote: '', context: '', message: 'Nội dung tin nhắn', note: '' }, { id: authoringId('contacts'), label: 'Danh bạ', contacts: [NEW_ITEMS.contacts()], note: '' }]; }
  else if (mode === 'cashflows') { next.cards = []; next.cashflows = [NEW_ITEMS.cashflows()]; }
  else if (mode === 'plan') { next.cards = []; next.planResultFrom = ''; }
  return next;
}

export function normalizeInspect(value) {
  if (value.cashflows?.length && !value.cards) return { ...value, cards: [] };
  if ((value.shared || value.reference) && !value.cards) return { ...value, cards: [NEW_ITEMS.cards()] };
  return value;
}
