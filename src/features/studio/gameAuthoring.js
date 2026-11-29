import templates from './gameTemplates.json' with { type: 'json' };

export const GAME_LABELS = { NEED_WANT: 'Phân loại Cần / Muốn', BUDGET_BUILDER: 'Lập ngân sách', SAVINGS_RACE: 'Tích lũy tiết kiệm', CAREER_MATCH: 'Ghép công việc', SMART_SHOPPING: 'Mua sắm thông minh', COMPOUND_TIMELINE: 'Dòng thời gian tích lũy', LOAN_DETECTIVE: 'Thám tử khoản vay', SCAM_OR_SAFE: 'An toàn trước rủi ro', FUTURE_PLAN: 'Kế hoạch tương lai' };
const TITLES = { CH06_GAME_OFFERS: 'So sánh lời mời vay', CH06_GAME_REPAYMENT: 'Lập kế hoạch trả nợ', CH07_GAME_INSURANCE: 'Đọc thông tin bảo hiểm', CH07_GAME_SAFETY: 'Xử lý tin nhắn giả mạo', CH08_GAME_PORTFOLIO: 'Phân bổ đầu tư', CH08_GAME_CLAIMS: 'Kiểm tra lời quảng cáo', CH08_GAME_PLANNER: 'Lập kế hoạch tháng' };
export const gamePresets = kind => templates.filter(item => item.kind === kind).map(item => ({ ...item, label: TITLES[item.key] || GAME_LABELS[kind] }));
export function createGame(kind, id, key) {
  const template = templates.find(item => key ? item.key === key && item.kind === kind : item.kind === kind);
  if (!template) throw new Error('Loại mini-game này chưa có màn chơi mẫu được hỗ trợ.');
  return { ...structuredClone(template.game), id, kind, onComplete: { setFlags: {} } };
}

export function replaceGamePreset(current, key) {
  const next = createGame(current.kind, current.id, key);
  if (current.onComplete) next.onComplete = structuredClone(current.onComplete);
  return next;
}

/** Keep the learner's legacy answer fields consistent with envelope scoring after structure edits. */
export function synchronizeAnswers(next, previous) {
  if (Array.isArray(next)) return next.map((item, index) => synchronizeAnswers(item, item?.id ? previous?.find?.(old => old.id === item.id) : previous?.[index]));
  if (!next || typeof next !== 'object') return next;
  const copy = Object.fromEntries(Object.entries(next).map(([key, value]) => [key, synchronizeAnswers(value, previous?.[key])]));
  if (copy.grade?.rule?.eq !== undefined) {
    for (const key of ['answer', 'correctId', 'category']) {
      if (!(key in copy)) continue;
      const before = previous?.grade?.rule?.eq;
      if (before !== undefined && previous[key] !== before) continue;
      if (before !== undefined && copy.grade.rule.eq === before && copy[key] !== previous[key]) copy.grade.rule.eq = copy[key];
      else copy[key] = copy.grade.rule.eq;
    }
  }
  return copy;
}
