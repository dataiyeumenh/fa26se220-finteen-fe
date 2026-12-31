import { auth } from "../../../../api/auth.api.js";

export const teacherGroupsApi = {
  listGroups: () => auth.accountRequest("/api/groups"),
  listGroupSlots: (groupId) =>
    auth.accountRequest(`/api/groups/${encodeURIComponent(groupId)}/slots`),
  groupCapacity: (groupId) =>
    auth.accountRequest(`/api/groups/${encodeURIComponent(groupId)}/capacity`),
  getQuota: () => auth.accountRequest("/api/me/quota"),
  openGroup: (name, context, plannedSize) =>
    auth.accountRequest("/api/groups", {
      body: { name: name.trim(), context, plannedSize: Number(plannedSize) },
    }),
  confirmConsent: (groupId) =>
    auth.accountRequest(`/api/groups/${encodeURIComponent(groupId)}/consent`, {
      method: "POST",
    }),
  closeGroup: (groupId) =>
    auth.accountRequest(`/api/groups/${encodeURIComponent(groupId)}/close`, {
      method: "POST",
    }),
  updateGroupSize: (groupId, plannedSize) =>
    auth.accountRequest(`/api/groups/${encodeURIComponent(groupId)}`, {
      method: "PATCH",
      body: { plannedSize: Number(plannedSize) },
    }),
  openSlot: ({ groupId, displayName, pin, badge, goalName }) =>
    auth.accountRequest("/api/slots", {
      body: {
        groupId,
        displayName: displayName.trim(),
        pin,
        ...(goalName?.trim() ? { goalName: goalName.trim() } : {}),
        ...(badge ? { badge } : {}),
      },
    }),
  openSlots: (groupId, items) =>
    auth.accountRequest("/api/slots/bulk", {
      body: {
        slots: items.map((item) => ({
          groupId,
          displayName: item.displayName.trim(),
          pin: item.pin,
          ...(item.goalName?.trim() ? { goalName: item.goalName.trim() } : {}),
        })),
      },
    }),
  updateSlot: (slotId, displayName, pin, goalName) =>
    auth.accountRequest(`/api/slots/${encodeURIComponent(slotId)}`, {
      method: "PATCH",
      body: { displayName: displayName.trim(), ...(pin ? { pin } : {}), ...(goalName != null ? { goalName: goalName.trim() } : {}) },
    }),
  wipeSlot: (slotId) =>
    auth.accountRequest(`/api/slots/${encodeURIComponent(slotId)}`, {
      method: "DELETE",
    }),
};
