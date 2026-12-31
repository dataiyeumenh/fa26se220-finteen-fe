import { useAutoRefresh } from '../../../../hooks/useAutoRefresh.js';
import { useCallback, useEffect, useState } from "react";
import { adminDashboardApi as auth } from "../api/adminDashboardApi";
import { adminRoleLabel } from "../adminLabels";
import { auth as authSession } from "@/api/auth.api";
import { useWorkspace } from "../../../../features/workspace/useWorkspace";

const errorMessage = (error, fallback) => error?.message || fallback;

export default function useAdminDashboard() {
  const { actor, loading, authError } = useWorkspace();
  return {
    actor,
    loading,
    error: authError,
    logout: () => authSession.signOut(),
  };
}

export function useAdminPlans({ autoRefresh = true } = {}) {
  const [plans, setPlans] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [notice, setNotice] = useState(null);
  const load = async () => {
    setLoading(true);
    setNotice(null);
    try {
      setPlans(
        Object.fromEntries(
          ((await auth.listPlans()) || []).map((plan) => [plan.kind, plan]),
        ),
      );
    } catch (error) {
      setNotice({
        type: "error",
        text: errorMessage(error, "Không tải được bảng giá."),
      });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);
  useAutoRefresh(async ({ isCurrent }) => {
    const rows = await auth.listPlans();
    if (isCurrent()) setPlans(Object.fromEntries((rows || []).map(plan => [plan.kind, plan])));
  }, { enabled: autoRefresh && !loading && !saving });
  const save = async (kind, price, addonPrice) => {
    setSaving(kind);
    setNotice(null);
    try {
      const result = await auth.setPlanPrice(kind, price);
      let updated = result;
      if (Number.isFinite(addonPrice) && addonPrice > 0) {
        const addonResult = await auth.setAddonPrice(kind, addonPrice);
        updated = { ...result, ...addonResult, addonPrice };
      }
      setPlans((current) => ({ ...current, [kind]: updated }));
      setNotice({
        type: "success",
        text: `Đã cập nhật gói ${kind}. Bảng giá công khai có hiệu lực ngay.`,
      });
      return true;
    } catch (error) {
      setNotice({
        type: "error",
        text: errorMessage(error, "Không cập nhật được bảng giá."),
      });
      return false;
    } finally {
      setSaving("");
    }
  };
  return { plans, loading, saving, notice, load, save };
}

export function useAdminTransactions(status, page, size = 20) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reconciling, setReconciling] = useState("");
  const [notice, setNotice] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  useEffect(() => {
    auth
      .listAdminTransactions({ status, page, size })
      .then((result) => {
        setRows(result || []);
        setNotice(null);
      })
      .catch((error) =>
        setNotice({
          type: "error",
          text: errorMessage(error, "Không tải được giao dịch."),
        }),
      )
      .finally(() => setLoading(false));
  }, [page, refreshVersion, size, status]);
  const reconcile = async (orderCode) => {
    setReconciling(String(orderCode));
    setNotice(null);
    try {
      const result = await auth.reconcileTransaction(orderCode);
      setRows((current) =>
        current.map((row) =>
          String(row.orderCode) === String(orderCode)
            ? { ...row, ...result }
            : row,
        ),
      );
      setNotice({
        type: "success",
        text: `Đã đối soát đơn ${orderCode}: ${result.status}.`,
      });
    } catch (error) {
      setNotice({
        type: "error",
        text: errorMessage(error, "Không đối soát được giao dịch."),
      });
    } finally {
      setReconciling("");
    }
  };
  return {
    rows,
    loading,
    reconciling,
    notice,
    reload: () => {
      setLoading(true);
      setRefreshVersion((value) => value + 1);
    },
    reconcile,
  };
}

export function useAdminAccountSearch(onFound) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const search = async (email) => {
    setLoading(true);
    setError("");
    onFound(null);
    try {
      onFound(await auth.findAdminAccount(email));
    } catch (searchError) {
      setError(
        errorMessage(searchError, "Không tìm thấy tài khoản với email này."),
      );
    } finally {
      setLoading(false);
    }
  };
  return { loading, error, search };
}

export function useAdminRoleAccounts(reloadKey, q = "", role = "", page = 0, size = 20) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      auth
        .listAdminAccounts({ q, role, page, size })
        .then((list) => {
          if (!active) return;
          setRows(Array.isArray(list) ? list : (list?.items ?? []));
          setError("");
        })
        .catch((loadError) => {
          if (!active) return;
          setRows([]);
          setError(
            errorMessage(loadError, "Không tải được danh sách tài khoản."),
          );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, q, reloadKey, refreshVersion, role, size]);
  useAutoRefresh(async ({ isCurrent }) => {
    const list = await auth.listAdminAccounts({ q, role, page, size });
    if (isCurrent()) { setRows(Array.isArray(list) ? list : list?.items || []); setError(''); }
  }, { enabled: !loading, scope: JSON.stringify([q, role, page, size, reloadKey]) });
  return {
    rows,
    loading,
    error,
    reload: () => {
      setLoading(true);
      setRefreshVersion((value) => value + 1);
    },
  };
}

export function useAdminRoles() {
  const [account, setAccount] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [listVersion, setListVersion] = useState(0);
  const chooseAccount = (value) => {
    setAccount(value);
    setNotice(null);
  };
  const changeRole = async ({ action, role, reason }) => {
    if (!account) return false;
    setBusy(true);
    setNotice(null);
    try {
      const method =
        action === "grant" ? auth.grantAdminRole : auth.revokeAdminRole;
      const result = await method({ subjectId: account.id, role, reason });
      setAccount((current) => ({ ...current, roles: result.roles || [] }));
      setListVersion((version) => version + 1);
      setNotice({
        type: "success",
        text: `${action === "grant" ? "Đã cấp" : "Đã thu hồi"} vai trò ${adminRoleLabel(role)} cho ${account.email}.`,
      });
      return true;
    } catch (error) {
      setNotice({
        type: "error",
        text: errorMessage(error, "Không thay đổi được vai trò."),
      });
      return false;
    } finally {
      setBusy(false);
    }
  };
  return {
    account,
    busy,
    notice,
    listVersion,
    chooseAccount,
    changeRole,
    setNotice,
  };
}

export function useAdminRoleLogs(appliedSubjectId, page, size = 50) {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ totalElements: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    auth
      .listAdminRoleLogs({ subjectId: appliedSubjectId, page, size })
      .then((list) => {
        if (!active) return;
        setRows(Array.isArray(list) ? list : (list?.items ?? []));
        setPagination(Array.isArray(list)
          ? { totalElements: list.length, totalPages: list.length ? 1 : 0 }
          : { totalElements: list?.totalElements ?? 0, totalPages: list?.totalPages ?? 0 });
        setError("");
      })
      .catch((loadError) => {
        if (!active) return;
        setRows([]);
        setPagination({ totalElements: 0, totalPages: 0 });
        setError(errorMessage(loadError, "Không tải được nhật ký phân quyền."));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedSubjectId, page, refreshVersion, size]);
  useAutoRefresh(async ({ isCurrent }) => {
    const list = await auth.listAdminRoleLogs({ subjectId: appliedSubjectId, page, size });
    if (!isCurrent()) return;
    setRows(Array.isArray(list) ? list : list?.items || []);
    setPagination(Array.isArray(list) ? { totalElements: list.length, totalPages: list.length ? 1 : 0 } : { totalElements: list?.totalElements || 0, totalPages: list?.totalPages || 0 });
    setError('');
  }, { enabled: !loading, scope: JSON.stringify([appliedSubjectId, page, size]) });
  return {
    rows,
    pagination,
    loading,
    error,
    startLoading: () => setLoading(true),
    reload: () => {
      setLoading(true);
      setRefreshVersion((value) => value + 1);
    },
  };
}

export function useAdminEntitlement() {
  const [account, setAccount] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [listVersion, setListVersion] = useState(0);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const chooseAccount = (value) => {
    setAccount(value);
    setNotice(null);
  };
  const grant = async ({ kind, reason }) => {
    if (!account) return false;
    setBusy(true);
    setNotice(null);
    try {
      await auth.grantEntitlement({
        accountId: account.id,
        kind,
        reason,
      });
      setAccount((current) => ({
        ...current,
        plans: [...new Set([...(current.plans || []), kind])],
      }));
      setListVersion((version) => version + 1);
      setNotice({
        type: "success",
        text: `Đã cấp gói ${kind} cho ${account.email}.`,
      });
      return true;
    } catch (error) {
      const message = error?.code === 4008
        ? "Tài khoản đã có gói loại này."
        : errorMessage(error, "Không cấp được gói.");
      setNotice({
        type: "error",
        text: message,
      });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const grantPack = async ({ kind, packs, reason }) => {
    if (!account) return false;
    setBusy(true);
    setNotice(null);
    try {
      const result = await auth.grantEntitlementPack({
        accountId: account.id,
        kind,
        packs,
        reason,
      });
      setListVersion((version) => version + 1);
      setNotice({
        type: "success",
        text: `Đã cấp ${result.packs ?? packs} pack (${result.slots ?? "—"} slot) cho ${account.email}.`,
      });
      return true;
    } catch (error) {
      const message = error?.code === 3005
        ? "Tài khoản chưa có gói gốc tương ứng."
        : errorMessage(error, "Không cấp được pack.");
      setNotice({ type: "error", text: message });
      return false;
    } finally {
      setBusy(false);
    }
  };
  return {
    account,
    busy,
    notice,
    listVersion,
    chooseAccount,
    grant,
    grantPack,
    dismissNotice,
  };
}
