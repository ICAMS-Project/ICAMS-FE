import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { SpeakerForm } from "../components/SpeakerForm";
import { useSpeakerDetail, useUpdateSpeaker } from "../hooks/useSpeakers";
import type { SpeakerFormData } from "../schema";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { ErrorState } from "@/shared/components/common/ErrorState";

export default function ManageSpeakerEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const { data: speaker, isLoading, error } = useSpeakerDetail(id as string);
  const updateMutation = useUpdateSpeaker();

  const handleSubmit = (data: SpeakerFormData) => {
    if (!id) return;
    
    updateMutation.mutate(
      { id, data },
      {
        onSuccess: () => {
          navigate("/speakers");
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || !speaker) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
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
        <ErrorState 
          title="Không tìm thấy diễn giả"
          description="Diễn giả này không tồn tại hoặc đã bị xóa."
        />
      </div>
    );
  }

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
        <h1 className="text-3xl font-bold tracking-tight">Chỉnh sửa diễn giả</h1>
        <p className="text-muted-foreground mt-1">
          Cập nhật thông tin chi tiết cho diễn giả "{speaker.fullName}".
        </p>
      </div>

      <div className="bg-background rounded-xl border shadow-xs p-6 md:p-8">
        <SpeakerForm
          defaultValues={{
            fullName: speaker.fullName,
            email: speaker.email,
            speakerType: speaker.speakerType,
          }}
          onSubmit={handleSubmit}
          isPending={updateMutation.isPending}
          submitLabel="Lưu thay đổi"
        />
      </div>
    </div>
  );
}
