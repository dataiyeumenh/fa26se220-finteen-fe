import { auth } from "../../../../api/auth.api.js";

export const createParentReportsApi = client => ({
  listGroups: () => client.accountRequest("/api/groups"),
  listSlots: async id => {
    const slots = await client.accountRequest(`/api/groups/${encodeURIComponent(id)}/slots`);
    if (!Array.isArray(slots)) throw new Error("Không tải được danh sách hồ sơ con.");
    return slots;
  },
});
export const parentReportsApi = createParentReportsApi(auth);
