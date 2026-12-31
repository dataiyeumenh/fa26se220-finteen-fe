import { useSearchParams } from "react-router-dom";
import ReportFrame, { Result } from "../../../LearnerReport/components/ReportFrame";
import useLearnerReport from "../../../LearnerReport/hooks/useLearnerReport";
import { Report } from "../../../LearnerReport/components/LearnerReportContent";

export default function ParentReportsContent({ reportState }) {
  const [params, setParams] = useSearchParams();
  const rows = reportState?.detail?.data;
  const slots = Array.isArray(rows) ? rows.filter(s => s?.id && s.status !== "WIPED") : [];
  const slot = slots.find(s => s.id === params.get("slot")) || slots[0];
  const resource = useLearnerReport(slot?.id);
  return <ReportFrame state={reportState} onRefresh={resource.refresh}>
    {slot ? <>
      {slots.length > 1 && <div className="jr-tools">{slots.map(s => <button key={s.id} aria-pressed={slot.id === s.id}
        onClick={() => setParams({group:reportState.group.id, slot:s.id})}>{s.displayName}</button>)}</div>}
      <Result resource={resource}>{resource.data && <Report family key={slot.id} data={resource.data}/>}</Result>
    </> : <p className="jr-panel">Gia đình chưa có hồ sơ con.</p>}
  </ReportFrame>;
}
