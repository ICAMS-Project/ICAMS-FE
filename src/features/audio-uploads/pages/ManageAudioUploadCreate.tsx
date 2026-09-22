import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { useUploadAudio } from "../hooks/useAudioUploads";
import { AudioUploadForm } from "../components/AudioUploadForm";

export default function ManageAudioUploadCreate() {
  const navigate = useNavigate();
  const uploadMutation = useUploadAudio();

  const handleUpload = (data: { file: File }) => {
    uploadMutation.mutate(data, {
      onSuccess: () => {
        navigate("/audio-uploads");
      },
    });
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-16 flex flex-col items-center">
      <div className="mb-12 text-center relative w-full flex flex-col items-center">
        <Link 
          to="/audio-uploads"
          className="absolute left-0 top-1 inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Quay lại
        </Link>
        <h1 className="text-4xl font-black tracking-tight text-foreground">
          Tải lên bản ghi cuộc họp
        </h1>
        <p className="text-muted-foreground mt-3 max-w-2xl text-base">
          Tải file âm thanh hoặc video lên hệ thống để lưu trữ và tự động phân tích thành văn bản (nếu có hỗ trợ).
        </p>
      </div>

      <div className="w-full max-w-3xl">
        <AudioUploadForm 
          onSubmit={handleUpload}
          isPending={uploadMutation.isPending}
        />
      </div>
    </div>
  );
}
