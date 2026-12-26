import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const jobs = [
  { label: "Phụ gia đình", pay: 5, result: "Bé soạn túi đồ ăn và cùng mẹ giao đơn cuối." },
  { label: "Phụ cô Hạnh", pay: 8, result: "Bé xếp cốc và khăn giấy theo mẫu cô Hạnh chỉ." },
];

export function DemoModal({ open, onOpenChange }) {
  const [job, setJob] = useState(null);
  const allowance = 4;

  function handleOpenChange(nextOpen) {
    if (!nextOpen) setJob(null);
    onOpenChange(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="public-home-demo sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Ngày 1 – Những đồng tiền đầu tiên</DialogTitle>
          <DialogDescription>
            Mẹ cho Bé 4 xu tiền tiêu vặt. Món đồ Bé thích có giá 100 xu.
            Hôm nay, Bé có thể chọn một nơi để phụ giúp.
          </DialogDescription>
        </DialogHeader>
        {job ? (
          <div className="space-y-3">
            <div aria-live="polite">
              <p>{job.result}</p>
              <p>Bé nhận {job.pay} xu tiền công và hiện có <strong>{allowance + job.pay} xu</strong>.</p>
            </div>
            <Button type="button" variant="outline" onClick={() => setJob(null)}>Thử lựa chọn khác</Button>
          </div>
        ) : (
          <div className="grid gap-2">
            {jobs.map((option) => (
              <Button key={option.label} type="button" variant="outline" onClick={() => setJob(option)}>
                {option.label} (+{option.pay} xu)
              </Button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
