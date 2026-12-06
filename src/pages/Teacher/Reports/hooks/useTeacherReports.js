import { useAutoRefresh } from '../../../../hooks/useAutoRefresh.js';
import { useCallback, useEffect, useRef, useState } from "react";
import { teacherReportsApi as api } from "../api/teacherReportsApi";

const cacheKey = (groupId, chapterNumber) => `${groupId}:${chapterNumber}`;

export default function useTeacherReports(options = {}) {
  const { requestedGroupId = "" } = options;
  const [groups, setGroups] = useState([]);
  const [groupId, setGroupIdState] = useState("");
  const [courseReport, setCourseReport] = useState(null);
  const [chapterReports, setChapterReports] = useState({});
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const activeGroupRef = useRef("");
  const courseCache = useRef(new Map());
  const chapterCache = useRef(new Map());
  const inflight = useRef(new Map());

  const runRequest = useCallback(async (key, request, { initial = false, silent = false } = {}) => {
    if (inflight.current.has(key)) return inflight.current.get(key);
    if (initial) setLoading(true);
    else if (!silent) setUpdating(true);
    if (!silent) setWarning("");
    const pending = request()
      .catch((requestError) => {
        const message = requestError.message || "Chưa tải được báo cáo lớp.";
        if (initial) setError(message);
        else if (!silent) setWarning(message);
        return null;
      })
      .finally(() => {
        inflight.current.delete(key);
        if (initial) setLoading(false);
        else if (!silent) setUpdating(false);
      });
    inflight.current.set(key, pending);
    return pending;
  }, []);

  const loadCourse = useCallback(async (targetGroupId, { force = false, initial = false, silent = false, isCurrent = () => true } = {}) => {
    if (!targetGroupId) return null;
    if (!force && courseCache.current.has(targetGroupId)) {
      const cached = courseCache.current.get(targetGroupId);
      if (activeGroupRef.current === targetGroupId) setCourseReport(cached);
      return cached;
    }
    const value = await runRequest(`course:${targetGroupId}`, () => api.getCourseReport(targetGroupId), { initial, silent });
    if (value && isCurrent()) {
      courseCache.current.set(targetGroupId, value);
      if (activeGroupRef.current === targetGroupId) setCourseReport(value);
    }
    return value;
  }, [runRequest]);

  const loadChapter = useCallback(async (targetGroupId, chapterNumber, { force = false, silent = false, isCurrent = () => true } = {}) => {
    const number = Number(chapterNumber);
    if (!targetGroupId || !Number.isInteger(number) || number < 1) return null;
    const key = cacheKey(targetGroupId, number);
    if (!force && chapterCache.current.has(key)) return chapterCache.current.get(key);
    const value = await runRequest(`chapter:${key}`, () => api.getChapterReport(targetGroupId, number), { silent });
    if (value && isCurrent()) {
      chapterCache.current.set(key, value);
      setChapterReports((current) => ({ ...current, [key]: value }));
    }
    return value;
  }, [runRequest]);

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      setError("");
      try {
        const values = ((await api.listGroups()) || [])
          .filter((group) => group.context === "CLASS")
          .sort((a, b) => Number(Boolean(a.closedAt)) - Number(Boolean(b.closedAt)));
        if (!active) return;
        setGroups(values);
        const target = values.some((group) => group.id === requestedGroupId) ? requestedGroupId : values[0]?.id || "";
        activeGroupRef.current = target;
        setGroupIdState(target);
        if (target) await loadCourse(target, { initial: true });
        else setLoading(false);
      } catch (loadError) {
        if (!active) return;
        setError(loadError.message || "Chưa tải được danh sách lớp.");
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [loadCourse, requestedGroupId]);

  const setGroupId = useCallback((nextGroupId) => {
    activeGroupRef.current = nextGroupId;
    setGroupIdState(nextGroupId);
    setCourseReport(courseCache.current.get(nextGroupId) || null);
    void loadCourse(nextGroupId);
  }, [loadCourse]);

  const refresh = useCallback((options = {}) => loadCourse(groupId, { ...options, force: true }), [groupId, loadCourse]);
  const refreshChapter = useCallback((chapterNumber, options = {}) => loadChapter(groupId, chapterNumber, { ...options, force: true }), [groupId, loadChapter]);
  useAutoRefresh(async ({ isCurrent }) => {
    const values = ((await api.listGroups()) || []).filter(item => item.context === 'CLASS');
    if (!isCurrent()) return;
    setGroups(values);
    const target = values.some(item => item.id === groupId) ? groupId : values[0]?.id || '';
    if (target !== groupId) setGroupId(target);
    if (target) await loadCourse(target, { force: true, silent: true, isCurrent });
    else setCourseReport(null);
  }, { enabled: !loading, scope: groupId });
  const selectedGroup = groups.find((group) => group.id === groupId) || null;
  const getChapterReport = useCallback((chapterNumber) => chapterReports[cacheKey(groupId, chapterNumber)] || chapterCache.current.get(cacheKey(groupId, chapterNumber)) || null, [chapterReports, groupId]);

  return { groups, selectedGroup, groupId, setGroupId, courseReport, getChapterReport, loadCourse, loadChapter, refresh, refreshChapter, loading, updating, error, warning };
}
