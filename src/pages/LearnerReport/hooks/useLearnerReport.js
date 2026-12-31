import { useState, useEffect } from "react";
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { learnerReportApi } from "../api/learnerReportApi";

export function useResource(load, id, expectList = false) {
  const [result, set] = useState({});
  const [attempt, retry] = useState(0);
  const refresh = () => retry(n => n + 1);
  useEffect(() => {
    if (!id) return;
    let active = true;
    Promise.resolve().then(() => load(id)).then(data => {
      if (expectList && !Array.isArray(data)) throw new Error("Không tải được danh sách nhóm.");
      if (data == null) throw new Error("Chưa có dữ liệu.");
      if (active) set({ id, data });
    }).catch(e => {
      const error = e.code === 3004 ? "Bạn không có quyền xem báo cáo này." :
        e.code === 5004 ? "Hồ sơ này không còn hoạt động." : e.message || "Không tải được báo cáo.";
      if (active) set({ id, error });
    });
    return () => { active = false; };
  }, [load, id, attempt, expectList]);
  const current = result.id === id ? result : {};
  useAutoRefresh(refresh, { enabled: Boolean(id && current.data), scope: id });
  return { ...current, loading: Boolean(id && !current.id), refresh };
}

export function useReportGroup(api, context, requested, load) {
  const groups = useResource(api.listGroups, context, true);
  const choices = (groups.data || []).filter(g => g?.context === context)
    .sort((a,b) => Number(!!a.closedAt) - Number(!!b.closedAt));
  const group = choices.find(g => g.id === requested) || choices[0];
  const detail = useResource(load, group?.id);
  return { choices, group, groups, detail };
}

export default function useLearnerReport(id) {
  return useResource(learnerReportApi.getSlotReport, id);
}
