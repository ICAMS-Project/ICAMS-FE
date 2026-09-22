import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { VoiceSampleUploadForm } from "../components/VoiceSampleUploadForm";
import { useUploadVoiceSample } from "../hooks/useVoiceSamples";
import type { UploadVoiceSampleDto } from "../types";

export default function ManageVoiceSampleUpload() {
  const navigate = useNavigate();
  const uploadMutation = useUploadVoiceSample();

  const handleSubmit = (data: UploadVoiceSampleDto) => {
    uploadMutation.mutate(data, {
      onSuccess: () => {
        navigate("/voice-samples");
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
          <Link to="/voice-samples">
            <ChevronLeft className="mr-2 h-4 w-4" />
            Quay lại danh sách
          </Link>
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">Tải lên bản ghi mới</h1>
        <p className="text-muted-foreground mt-1">
          Tải lên file ghi âm mẫu (.wav, .mp3) và gắn cho một diễn giả tương ứng.
        </p>
      </div>

      <div className="bg-background rounded-xl border shadow-xs p-6 md:p-8">
        <VoiceSampleUploadForm
          onSubmit={handleSubmit}
          isPending={uploadMutation.isPending}
        />
      </div>
    </div>
  );
}
