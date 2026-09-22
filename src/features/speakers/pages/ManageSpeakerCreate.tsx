import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { SpeakerForm } from "../components/SpeakerForm";
import { useCreateSpeaker } from "../hooks/useSpeakers";
import type { SpeakerFormData } from "../schema";

export default function ManageSpeakerCreate() {
  const navigate = useNavigate();
  const createMutation = useCreateSpeaker();

  const handleSubmit = (data: SpeakerFormData) => {
    createMutation.mutate(data, {
      onSuccess: () => {
        navigate("/speakers");
      },
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <div className="mb-8">
        <Button
          variant="ghost"
          asChild
          className="-ml-4 mb-4 text-muted-foreground hover:text-foreground"
        >
          <Link to="/speakers">
            <ChevronLeft className="mr-2 h-4 w-4" />
            Quay lại danh sách
          </Link>
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">Thêm mới diễn giả</h1>
        <p className="text-muted-foreground mt-1">
          Nhập thông tin chi tiết để thêm một diễn giả mới vào hệ thống.
        </p>
      </div>

      <div className="bg-background rounded-xl border shadow-xs p-6 md:p-8">
        <SpeakerForm
          onSubmit={handleSubmit}
          isPending={createMutation.isPending}
          submitLabel="Thêm mới"
        />
      </div>
    </div>
  );
}
