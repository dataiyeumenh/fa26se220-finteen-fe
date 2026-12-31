import { useReportGroup } from "../../../LearnerReport/hooks/useLearnerReport";
import { teacherReportsApi as api } from "../api/teacherReportsApi";

export default function useTeacherReports({ requestedGroupId }) {
  return useReportGroup(api, "CLASS", requestedGroupId, api.getGroupReport);
}
