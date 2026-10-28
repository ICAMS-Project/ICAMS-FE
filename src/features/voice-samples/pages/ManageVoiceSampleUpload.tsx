import { Link, useNavigate, useLocation } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { VoiceSampleUploadForm } from "../components/VoiceSampleUploadForm";
import { useUploadVoiceSample } from "../hooks/useVoiceSamples";
import type { UploadVoiceSampleDto } from "../types";
import { useTranslation } from "@/shared/i18n";

export default function ManageVoiceSampleUpload() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  const uploadMutation = useUploadVoiceSample();

  const basePath = isAdmin ? "/admin/voice-models" : "/voice-samples";

  const handleSubmit = (data: UploadVoiceSampleDto) => {
    uploadMutation.mutate(data, {
      onSuccess: () => {
        navigate(basePath);
      },
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <div className="mb-6">
        <Button
          variant="ghost"
          asChild
          className="-ml-4 mb-3 text-muted-foreground hover:text-foreground rounded-xl"
        >
          <Link to={basePath}>
            <ChevronLeft className="mr-1.5 h-4 w-4" />
            {t("voiceProfiles.backToList")}
          </Link>
        </Button>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t("voiceProfiles.uploadTitle")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t("voiceProfiles.uploadSubtitle")}
        </p>
      </div>

      <div className="bg-card rounded-3xl border border-border/80 shadow-xs p-6 md:p-8">
        <VoiceSampleUploadForm
          onSubmit={handleSubmit}
          isPending={uploadMutation.isPending}
        />
      </div>
    </div>
  );
}
