import { useEffect, useRef, useState } from "react";
import { affordabilityAt } from "./loanDetectiveRules.js";
import { gradeReflection } from "./compoundTimelineRules";
import { PhoneInspectDialog } from "./PhoneInspectDialog.jsx";
import "./compound-timeline.css";
import './loan-detective.css';
import { fill } from "./shoppingMissionRules.js";
import { InspectField } from './InspectField';

// Cards are read-only evidence. Reading never grants choice points or stats.
export function InspectCardsDialog({ inspect, onClose, editor }) {
  return inspect.layout === "phone" ? (
    <PhoneInspectDialog inspect={inspect} onClose={onClose} editor={editor} />
  ) : (
    <EvidenceCardsDialog inspect={inspect} onClose={onClose} editor={editor} />
  );
}

function EvidenceCardsDialog({ inspect, onClose, editor }) {
  const dialog = useRef(null);
  const [active, setActive] = useState(null);
  const [seen, setSeen] = useState(editor && !editor.readOnly ? [inspect.cards[0]?.id].filter(Boolean) : []);
  const editing = Boolean(editor);
  const activeId = editor?.activeCardId || active;
  const field = (path, value, label, type) => <InspectField editor={editor} path={path} value={value} label={label} type={type} />;
  useEffect(() => {
    if (editing) return;
    const previous = document.activeElement;
    dialog.current?.querySelector("button")?.focus();
    return () => previous?.focus();
  }, [editing]);
  const done =
    Boolean(inspect.reviewOnly || inspect.cashflows) ||
    inspect.cards.every((card) => seen.includes(card.id));
  function keys(event) {
    if (editor) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      if (done) onClose();
    }
    if (event.key !== "Tab") return;
    const controls = [
      ...dialog.current.querySelectorAll("button:not(:disabled),summary"),
    ];
    const first = controls[0],
      last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
  return (
    <div className="ch5-modal">
      <section
        ref={dialog}
        role={editor ? 'region' : 'dialog'}
        aria-modal={editor ? undefined : 'true'}
        aria-labelledby="ch5-inspect-title"
        className="ch5-dialog"
        onKeyDown={keys}
      >
        <header className="ch5-inspect-heading">
          <span>{field(['eyebrow'], inspect.eyebrow ?? "SỔ TAY KHÁM PHÁ CỦA AN", 'dòng mở đầu')}</span>
          <h3 id="ch5-inspect-title">{field(['buttonText'], inspect.buttonText, 'tiêu đề bảng thông tin')}</h3>
          <p>
            {field(['subtitle'], inspect.subtitle ?? (inspect.cashflows
              ? "Thu nhập − tiền sinh hoạt − tiền trả gói B = tiền còn lại."
              : "Chạm vào từng thẻ để đọc. Thẻ đã xem sẽ được đánh dấu ✓."), 'hướng dẫn mở thẻ')}
          </p>
        </header>
        {(inspect.dataText || editor) && (
          <p className="ch5-inspect-context">{field(['dataText'], inspect.dataText, 'lời giới thiệu bảng thông tin')}</p>
        )}
        {inspect.shared && (
          <aside className="inspect-shared" aria-label={inspect.shared.label}>
            <b>{field(['shared', 'label'], inspect.shared.label, 'tiêu đề thông tin chung')}</b>
            <ul>
              {inspect.shared.items.map((item, index) => (
                <li key={index}>{field(['shared', 'items', index], item, `thông tin chung ${index + 1}`)}</li>
              ))}
            </ul>
          </aside>
        )}
        {!inspect.cashflows && (
          <nav aria-label="Thẻ dữ kiện" data-card-count={inspect.cards.length}>
            {inspect.cards.map((card, index) => (
              <button
                key={card.id}
                aria-label={card.label}
                aria-pressed={activeId === card.id}
                onClick={() => {
                  setActive(card.id);
                  editor?.onActiveCard?.(card.id);
                  setSeen((prev) => [...new Set([...prev, card.id])]);
                }}
              >
                <span className="ch5-card-art" aria-hidden="true">
                  {card.image ? (
                    <img src={card.image} alt="" />
                  ) : (
                    ["⌕", "♧", "◷"][index % 3]
                  )}
                </span>
                <b>{card.label}</b>
                <span className="ch5-card-state">
                  {seen.includes(card.id) ? "✓ Đã xem" : "Nhấn để mở"}
                </span>
              </button>
            ))}
          </nav>
        )}
        {!inspect.cashflows && !activeId && (
          <div className="ch5-inspect-empty">
            <span aria-hidden="true">✦</span>
            <p>
              Chọn một thẻ phía trên.
              <br />
              Mỗi thẻ có một mảnh thông tin giúp bạn quyết định.
            </p>
          </div>
        )}
        {inspect.cashflows && (
          <>
            <div className="loan-affordability-cards">
              {inspect.cashflows.map((flow, index) => {
                const budget = affordabilityAt(flow);
                const cash = (n) => `${n.toLocaleString("vi-VN")}đ`;
                return (
                  <article key={flow.id} className="loan-affordability-card">
                    <h4>{field(['cashflows', index, 'label'], flow.label, `tên tình huống ${index + 1}`)}</h4>
                    <dl>
                      <div>
                        <dt>Thu nhập</dt>
                        <dd>{field(['cashflows', index, 'income'], cash(budget.income), `thu nhập tình huống ${index + 1}`, 'number')}</dd>
                      </div>
                      <div>
                        <dt>Tiền sinh hoạt</dt>
                        <dd>− {field(['cashflows', index, 'essentials'], cash(budget.essentials), `chi sinh hoạt tình huống ${index + 1}`, 'number')}</dd>
                      </div>
                      <div>
                        <dt>Trả gói B</dt>
                        <dd>− {field(['cashflows', index, 'repayment'], cash(budget.repayment), `tiền trả tình huống ${index + 1}`, 'number')}</dd>
                      </div>
                    </dl>
                    <output>
                      <span>
                        {budget.remaining >= 0 ? "Còn lại" : "Còn thiếu"}
                      </span>
                      <strong>{cash(Math.abs(budget.remaining))}</strong>
                    </output>
                    <p>
                      {budget.remaining >= 0
                        ? "✓ Đủ tiền trả trong tháng này"
                        : "Chưa đủ tiền trả trong tháng này"}
                    </p>
                  </article>
                );
              })}
            </div>
            <p className="loan-affordability-takeaway">
              {field(['takeaway'], inspect.takeaway ?? "Cả hai tháng đều trả được 550.000đ. Khi thu nhập giảm, chỉ còn 150.000đ cho việc khác. Cần theo dõi thu nhập để duy trì lịch 12 tháng.", 'nhận xét bảng dòng tiền')}
            </p>
          </>
        )}
        {inspect.cards
          .filter((card) => card.id === activeId)
          .map((card) => (
            <article
              className={`ch5-card${card.sections ? " ch5-structured-note" : ""}`}
              key={card.id}
              aria-live="polite"
            >
              <span className="ch5-card-bookmark" aria-hidden="true">
                GHI CHÚ
              </span>
              <h4>{field(['cards', inspect.cards.indexOf(card), 'label'], card.label, 'tên thẻ thông tin')}</h4>
              {card.facts ? (
                <dl className="inspect-facts">
                  {card.facts.map(([label, value], index) => (
                    <div key={index}>
                      <dt>{field(['cards', inspect.cards.indexOf(card), 'facts', index, 0], label, `tên dữ kiện ${index + 1}`)}</dt>
                      <dd>{field(['cards', inspect.cards.indexOf(card), 'facts', index, 1], value, `giá trị dữ kiện ${index + 1}`)}</dd>
                    </div>
                  ))}
                </dl>
              ) : card.sections ? (
                <>
                  <dl className="ch5-note-sections">
                    {card.sections.map((section, index) => (
                      <div key={index}>
                        <dt>{field(['cards', inspect.cards.indexOf(card), 'sections', index, 'label'], section.label, `tên phần ${index + 1}`)}</dt>
                        <dd>
                          <ul>
                            {section.items.map((item, line) => (
                              <li key={line}>{field(['cards', inspect.cards.indexOf(card), 'sections', index, 'items', line], item, `nội dung phần ${index + 1}, dòng ${line + 1}`)}</li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {(card.note || editor) && (
                    <p className="ch5-note-takeaway">
                      <b>Nhớ đối chiếu:</b> {field(['cards', inspect.cards.indexOf(card), 'note'], card.note, 'ghi chú đối chiếu')}
                    </p>
                  )}
                </>
              ) : (
                <p>{field(['cards', inspect.cards.indexOf(card), 'text'], card.text, 'nội dung thẻ')}</p>
              )}
            </article>
          ))}
        {inspect.reference && (
          <aside
            className="ch5-course-reference"
            aria-label={inspect.reference.label}
          >
            {inspect.reference.image && (
              <img src={inspect.reference.image} alt="" />
            )}
            <div>
              <span>MỐC ĐỂ ĐỐI CHIẾU</span>
              <h4>{field(['reference', 'label'], inspect.reference.label, 'tên tài liệu đối chiếu')}</h4>
              <p>{field(['reference', 'text'], inspect.reference.text, 'nội dung tài liệu đối chiếu')}</p>
            </div>
          </aside>
        )}
        <footer className="ch5-inspect-footer">
          <div>
            {inspect.reviewOnly ? (
              <p>Xem lại khi cần; đóng để tiếp tục nhập kết quả.</p>
            ) : inspect.cashflows ? (
              <p>Bạn đã thấy phép tính của cả hai tháng.</p>
            ) : (
              <>
                <progress
                  max={inspect.cards.length}
                  value={seen.length}
                  aria-label="Số thẻ đã xem"
                />
                <p aria-live="polite">
                  Đã xem {seen.length}/{inspect.cards.length} thẻ.{" "}
                  {done
                    ? "Sẵn sàng trở lại câu chuyện!"
                    : "Mở đủ thẻ để tiếp tục nhé."}
                </p>
              </>
            )}
          </div>
          <button aria-label="Đóng" disabled={(editing && !editor.readOnly) || !done} onClick={onClose}>
            Xong rồi <span aria-hidden="true">→</span>
          </button>
        </footer>
      </section>
    </div>
  );
}

const information = [
  ["deadline", "Ngày cần tiền"],
  ["headline", "Lãi niêm yết"],
  ["withdrawal", "Cách tính lãi rút sớm"],
  ["fees", "Phí duy trì"],
  ["provider", "Tên nhà cung cấp"],
  ["protection", "Điều kiện bảo vệ"],
  ["color", "Màu biểu đồ"],
  ["friend", "Lời bạn giới thiệu"],
];
export function ChapterFivePlanSummary({ scene = {}, flags }) {
  const plan = scene.planSummary ?? {};
  const cash = (value) => `${value.toLocaleString("vi-VN")}đ`;
  const cases = plan.cases ?? [
    { flag: "term_maturity", text: "B: dự tính giữ đến tháng 12 để nhận {amount}, nhưng chưa có nguồn học phí cho tháng 3. Kế hoạch chưa đáp ứng thời hạn.", values: { amount: 1060000 } },
    { flag: "account_choice_A", text: "B: {amount} theo lãi rút sớm, đủ học phí.", values: { amount: 1005000 } },
    { flag: "topup_source_verified", text: "A: {amount} sau phí + {gap} dành từ khoản chi đã xác nhận; cần kiểm tra cuối tháng 1.", values: { amount: 992500, gap: 7500 } },
    { flag: "account_pending", text: "A: {amount} sau phí. Nguồn bù {gap} chưa xác minh; kế hoạch còn chờ.", values: { amount: 992500, gap: 7500 } },
    { text: "A: {amount} sau phí, còn thiếu {gap}. Kế hoạch lần này chưa đạt mục tiêu.", values: { amount: 992500, gap: 7500 } },
  ];
  const selected = cases.find((item) => !item.flag || flags[item.flag]);
  const provider = plan.provider ?? {
    flag: "provider_checked",
    yes: "Đã kiểm tra thông tin nhà cung cấp.",
    no: "Thông tin nhà cung cấp chưa được kiểm tra đầy đủ.",
  };
  const note = plan.note ?? {
    text: "Đây là kế hoạch. Ví hiện tại vẫn là {wallet}.",
    values: { wallet: 1000000 },
  };
  const formatLine = (line) => fill(line?.text ?? "", Object.fromEntries(
    Object.entries(line?.values ?? {}).map(([key, value]) => [key, typeof value === "number" ? cash(value) : value]),
  ));
  return (
    <aside className="ch5-plan-summary" aria-label="Kế hoạch dự kiến">
      <p>
        <b>{plan.title ?? "Dự kiến cuối tháng 3"}</b>
      </p>
      <p>
        {formatLine(selected)}
      </p>
      <p>
        {flags[provider.flag] ? provider.yes : provider.no}
      </p>
      <small>{formatLine(note)}</small>
    </aside>
  );
}
export function ChapterFiveReflection({ scene, flags, onComplete }) {
  const [selected, setSelected] = useState([]);
  const [method, setMethod] = useState("");
  const [action, setAction] = useState("");
  const [date, setDate] = useState("");
  const submitted = useRef(false);
  const first = scene.activity === "reflection1";
  const ready = first ? selected.length > 0 && method : action && date;
  function finish() {
    if (!ready || submitted.current) return;
    submitted.current = true;
    const answer = {
      selected,
      method,
      action,
      date,
      accountB: flags.account_choice_A && !flags.term_maturity,
      verified: flags.topup_source_verified,
    };
    const rubric = gradeReflection(scene.activity, answer);
    onComplete({
      ...scene.completionOption,
      reflectionScore: rubric.I + rubric.C + rubric.P,
      reflectionEvidenceScores: rubric,
      answer,
    });
  }
  return (
    <section className="ch5-reflection" aria-label="Nhìn lại quyết định">
      <span>NHÌN LẠI · {first ? "1/2" : "2/2"}</span>
      <h2>{scene.title}</h2>
      {first ? (
        <>
          <fieldset>
            <legend>
              Chọn các thông tin bạn sẽ dùng để kiểm tra quyết định
            </legend>
            {information.map(([id, label]) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={selected.includes(id)}
                  onChange={() =>
                    setSelected((prev) =>
                      prev.includes(id)
                        ? prev.filter((key) => key !== id)
                        : [...prev, id],
                    )
                  }
                />
                {label}
              </label>
            ))}
          </fieldset>
          <label>
            Phép kiểm tra nào sẽ đi cùng các dữ kiện đó?
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="">Chọn cách kiểm tra</option>
              <option value="rate">So riêng lãi suất niêm yết</option>
              <option value="net">
                Tính gốc + lãi theo thời hạn thực − phí rồi so với học phí
              </option>
              <option value="guess">Ước lượng bằng biểu đồ quảng cáo</option>
            </select>
          </label>
        </>
      ) : (
        <>
          <p>
            {flags.term_maturity
              ? "Bạn dự tính giữ B đủ 12 tháng. Mốc đó ảnh hưởng thế nào đến học phí tháng 3? Hãy nêu bài học cho lần sau."
              : flags.account_choice_A
                ? "Bạn chọn B và dự tính rút sau ba tháng. Hãy nêu điều chấp nhận đánh đổi và cách theo dõi."
                : "Nếu chọn A tiện rút nhưng sau phí thiếu tiền học, bước tiếp theo nào có thể thực hiện được?"}
          </p>
          <label>
            Hành động của bạn
            <select value={action} onChange={(e) => setAction(e.target.value)}>
              <option value="">Chọn hành động</option>
              <option value="keepB">
                Ghi rõ chấp nhận lãi rút sớm thấp của B để có tiền đúng hạn
              </option>
              <option value="verified">
                Giảm khoản chi chưa dùng theo thẻ ngân sách đã kiểm tra, dành
                7.500đ cho học phí
              </option>
              <option value="revise">
                Rút kinh nghiệm cho lần sau: cân nhắc B theo điều kiện rút sớm
              </option>
              <option value="hope">
                Giữ nguyên, hy vọng đến lúc đó sẽ có thêm tiền
              </option>
            </select>
          </label>
          <label>
            Mốc kiểm tra kế hoạch
            <select value={date} onChange={(e) => setDate(e.target.value)}>
              <option value="">Chọn mốc</option>
              <option value="month1">
                Cuối tháng 1: kiểm tra nguồn bù và ngày rút, còn thời gian sửa
              </option>
              <option value="month2">
                Cuối tháng 2: kiểm tra đủ tiền và điều kiện rút trước hạn
              </option>
              <option value="after">Sau hạn đóng học phí</option>
            </select>
          </label>
        </>
      )}
      <p>
        Hãy nhìn lại dữ kiện và chọn một bước bạn muốn làm tốt hơn ở lần sau.
      </p>
      <button disabled={!ready} onClick={finish}>
        Ghi nhận và tiếp tục
      </button>
    </section>
  );
}
