import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, GraduationCap, Minus, Plus, Users } from "lucide-react";

const plans = [
  { value: "PARENT", label: "Phụ huynh", slots: 2, Icon: Users },
  { value: "TEACHER", label: "Giáo viên", slots: 20, Icon: GraduationCap },
];

export function GrantPlanSelect({ id, value, onChange, disabled, pack = false, open, onOpenChange: setOpen }) {
  const [active, setActive] = useState(0);
  const root = useRef(null);
  const trigger = useRef(null);
  const selected = plans.find(plan => plan.value === value) || plans[0];
  const SelectedIcon = selected.Icon;

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = event => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside, true);
    return () => document.removeEventListener("pointerdown", closeOutside, true);
  }, [open, setOpen]);

  const choose = plan => {
    onChange(plan.value);
    setOpen(false);
    trigger.current?.focus();
  };
  const onKeyDown = event => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const current = open ? active : plans.indexOf(selected);
      setActive(event.key === "Home" ? 0 : event.key === "End" ? plans.length - 1 : (current + (event.key === "ArrowUp" ? -1 : 1) + plans.length) % plans.length);
      setOpen(true);
    } else if (open && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      choose(plans[active]);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  return <div className="admin-plan-select" data-admin-plan-select ref={root}>
    <input type="hidden" name="kind" value={value}/>
    <button
      ref={trigger} id={id} type="button" role="combobox" className="admin-plan-trigger"
      aria-expanded={open} aria-haspopup="listbox" aria-controls={`${id}-options`}
      aria-activedescendant={open ? `${id}-option-${active}` : undefined}
      disabled={disabled} onKeyDown={onKeyDown}
      onClick={() => { setActive(plans.indexOf(selected)); setOpen(!open); }}
    >
      <span className="admin-grant-plan-icon"><SelectedIcon size={17} aria-hidden="true"/></span>
      <span>{selected.label}{pack && <small>+{selected.slots} slot/pack</small>}</span>
      <ChevronDown size={16} className="admin-plan-chevron" aria-hidden="true"/>
    </button>
    {open && <div id={`${id}-options`} role="listbox" aria-label="Loại gói" className="admin-plan-options">
      {plans.map((plan, index) => <div
        id={`${id}-option-${index}`} key={plan.value} role="option" aria-selected={plan.value === value}
        className={`admin-plan-option${index === active ? " is-active" : ""}`}
        onPointerMove={() => setActive(index)} onMouseDown={event => event.preventDefault()}
        onClick={() => choose(plan)}
      >
        <span className="admin-grant-plan-icon"><plan.Icon size={17} aria-hidden="true"/></span>
        <span>{plan.label}{pack && <small>Thêm {plan.slots} chỗ học mỗi pack</small>}</span>
        {plan.value === value && <Check size={17} className="admin-plan-check" aria-hidden="true"/>}
      </div>)}
    </div>}
  </div>;
}

export function GrantPackQuantity({ value, onChange, disabled }) {
  const count = Math.min(1000, Math.max(1, Math.floor(Number(value) || 1)));
  return <div className="admin-pack-quantity" role="group" aria-label="Số pack">
    <button type="button" aria-label="Giảm số pack" disabled={disabled || count <= 1} onClick={() => onChange(String(count - 1))}><Minus size={17} aria-hidden="true"/></button>
    <input id="grant-pack-count" name="packs" type="number" inputMode="numeric" min="1" max="1000" step="1" required disabled={disabled} value={value} onChange={event => onChange(event.target.value)} onBlur={() => onChange(String(count))}/>
    <button type="button" aria-label="Tăng số pack" disabled={disabled || count >= 1000} onClick={() => onChange(String(count + 1))}><Plus size={17} aria-hidden="true"/></button>
  </div>;
}
