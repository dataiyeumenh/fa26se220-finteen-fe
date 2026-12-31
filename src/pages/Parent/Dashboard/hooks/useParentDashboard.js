import { useAutoRefresh } from '../../../../hooks/useAutoRefresh.js';
import { useCallback, useEffect, useState } from "react";
import { parentDashboardApi as auth } from "../api/parentDashboardApi";

export default function useParentDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refetch = useCallback(async ({ silent = false, isCurrent = () => true } = {}) => {
    if (!silent) setLoading(true);
    if (!silent) setError("");
    try {
      const [groupResult, quotaResult] = await Promise.allSettled([
        auth.listGroups(),
        auth.getQuota(),
      ]);
      if (groupResult.status === "rejected") throw groupResult.reason;
      const quotaRows = quotaResult.status === "fulfilled" ? quotaResult.value : null;
      const quotas = Array.isArray(quotaRows) ? quotaRows : quotaRows?.items || quotaRows?.quotas || [];
      const quota = quotas.find((item) => item.context === "FAMILY" || item.plan === "PARENT") || null;
      const groups = (groupResult.value || [])
        .filter((group) => group.context === "FAMILY")
        .sort(
          (a, b) => Number(Boolean(a.closedAt)) - Number(Boolean(b.closedAt)),
        );
      const group = groups[0] || null;
      const slots = group ? (await auth.listSlots(group.id) || []).filter(s => s.status !== "WIPED") : [];
      if (!isCurrent()) return;
      setDashboard({ group, slots, groupCount: groups.length, quota });
      if (quotaResult.status === "rejected") {
        setError("Chưa tải được số slot khả dụng. Vui lòng thử làm mới.");
      } else setError('');
    } catch (loadError) {
      if (!silent && isCurrent()) setError(loadError.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useAutoRefresh(context => refetch({ ...context, silent: true }), { enabled: !loading });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refetch();
  }, [refetch]);
  return { dashboard, loading, error, refetch };
}
