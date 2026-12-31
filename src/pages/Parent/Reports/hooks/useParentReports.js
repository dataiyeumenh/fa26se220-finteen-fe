import { useReportGroup } from "../../../LearnerReport/hooks/useLearnerReport";
import { parentReportsApi as api } from "../api/parentReportsApi";

export default function useParentReports({ requestedGroupId }) {
  return useReportGroup(api, "FAMILY", requestedGroupId, api.listSlots);
}
