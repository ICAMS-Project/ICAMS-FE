import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { Loader2, Mic } from "lucide-react";

import { Label } from "@/shared/components/ui/label";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { useSpeakers } from "@/features/speakers/hooks/useSpeakers";
import type { UploadVoiceSampleDto } from "../types";

const uploadSchema = z.object({
  speakerId: z.string().min(1, "Vui lòng chọn diễn giả"),
});

export interface VoiceSampleUploadFormProps {
  onSubmit: (data: UploadVoiceSampleDto) => void;
  isPending?: boolean;
}

export function VoiceSampleUploadForm({
  onSubmit,
  isPending,
}: VoiceSampleUploadFormProps) {
  const { data: speakers, isLoading: isLoadingSpeakers } = useSpeakers();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      speakerId: "",
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("audio/") && !file.type.startsWith("video/mp4") && !file.name.endsWith(".mp4")) {
        setFileError("Vui lòng chọn file âm thanh hợp lệ (VD: .wav, .mp3, .mp4)");
        setSelectedFile(null);
        return;
      }
      setFileError(null);
      setSelectedFile(file);
    } else {
      setSelectedFile(null);
    }
  };

  const handleFormSubmit = (data: { speakerId: string }) => {
    if (!selectedFile) {
      setFileError("Vui lòng tải lên một file âm thanh");
      return;
    }

    onSubmit({
      speakerId: data.speakerId,
      file: selectedFile,
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6 max-w-xl">
      {/* Speaker Select */}
      <div className="space-y-2">
        <Label htmlFor="speakerId">Diễn giả *</Label>
        <select
          id="speakerId"
          {...register("speakerId")}
          className={`flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
            errors.speakerId ? "border-destructive" : ""
          }`}
          disabled={isLoadingSpeakers}
        >
          <option value="">-- Chọn diễn giả --</option>
          {speakers?.map((speaker) => (
            <option key={speaker.id} value={speaker.id}>
              {speaker.fullName} ({speaker.email})
            </option>
          ))}
        </select>
        {errors.speakerId && (
          <p className="text-destructive text-xs">
            {errors.speakerId.message as string}
          </p>
        )}
      </div>

      {/* File Upload */}
      <div className="space-y-2">
        <Label htmlFor="file" className="flex items-center gap-2">
          <Mic className="h-4 w-4" />
          File ghi âm *
        </Label>
        <Input
          id="file"
          type="file"
          accept="audio/*, video/mp4, .mp4"
          onChange={handleFileChange}
          className={`cursor-pointer ${fileError ? "border-destructive" : ""}`}
        />
        <p className="text-xs text-muted-foreground">
          Chấp nhận các định dạng âm thanh như .wav, .mp3, .ogg, .mp4
        </p>
        {fileError && (
          <p className="text-destructive text-xs">{fileError}</p>
        )}
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        className="w-full flex items-center justify-center"
        disabled={isPending || isSubmitting}
      >
        {isPending || isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Đang tải lên...
          </>
        ) : (
          "Tải lên bản ghi"
        )}
      </Button>
    </form>
  );
}
