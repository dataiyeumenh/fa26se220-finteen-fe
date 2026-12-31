import { auth } from "../../../../api/auth.api.js";

export const teacherReportsApi = {
  listGroups: () => auth.accountRequest("/api/groups"),
  getGroupReport: id => auth.accountRequest(`/api/groups/${encodeURIComponent(id)}/report`),
};
