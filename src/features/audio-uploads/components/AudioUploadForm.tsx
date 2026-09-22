import { useState, useRef } from "react";
import { Loader2, FileAudio, FileVideo, Music } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import type { UploadAudioMeetingDto } from "../types";
import { cn } from "@/lib/utils";

export interface AudioUploadFormProps {
  onSubmit: (data: UploadAudioMeetingDto) => void;
  isPending?: boolean;
}

export function AudioUploadForm({
  onSubmit,
  isPending,
}: AudioUploadFormProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("audio/") && !file.type.startsWith("video/") && !file.name.endsWith(".mp4") && !file.name.endsWith(".mov")) {
        setFileError("Vui lòng chọn file âm thanh hoặc video hợp lệ (VD: .wav, .mp3, .mp4, .mov)");
        setSelectedFile(null);
        return;
      }
      setFileError(null);
      setSelectedFile(file);
    } else {
      setSelectedFile(null);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setFileError("Vui lòng chọn một file để tải lên");
      return;
    }

    onSubmit({
      file: selectedFile,
    });
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <form onSubmit={handleFormSubmit} className="w-full">
      <div className="bg-card rounded-[32px] shadow-xl overflow-hidden border border-border">
        
        {/* Tabs (Only one item kept as requested) */}
        <div className="flex items-center justify-center pt-8 pb-4">
          <div className="flex items-center gap-1 bg-muted/50 p-1.5 rounded-full border border-border">
            <button 
              type="button" 
              className="px-6 py-2 rounded-full bg-background text-primary font-semibold text-sm shadow-sm border border-border"
            >
              File máy tính
            </button>
          </div>
        </div>

        {/* Dropzone Area */}
        <div className="px-8 pb-8 pt-2">
          <div className={cn(
            "rounded-3xl border-2 border-dashed border-border bg-muted/20 p-12 flex flex-col items-center justify-center transition-colors",
            fileError ? "border-destructive/50 bg-destructive/5" : "hover:bg-muted/40",
            selectedFile ? "border-primary/30 bg-primary/5 hover:bg-primary/10" : ""
          )}>
            
            {!selectedFile ? (
              <>
                <div className="flex items-center justify-center mb-6 relative h-16 w-32">
                  <div className="absolute left-4 rotate-[-15deg] bg-amber-500 text-white p-3 rounded-xl shadow-lg">
                    <FileVideo className="w-6 h-6" />
                  </div>
                  <div className="absolute z-10 bg-primary text-primary-foreground p-4 rounded-xl shadow-xl -translate-y-2">
                    <FileAudio className="w-8 h-8" />
                  </div>
                  <div className="absolute right-4 rotate-[15deg] bg-rose-500 text-white p-3 rounded-xl shadow-lg">
                    <Music className="w-6 h-6" />
                  </div>
                </div>

                <h3 className="text-xl font-bold text-card-foreground mb-2">
                  Tải lên file từ máy tính
                </h3>
                <p className="text-muted-foreground text-sm mb-8 text-center max-w-sm">
                  Chọn file video hoặc âm thanh từ thiết bị của bạn để tải lên hệ thống
                </p>

                <Button
                  type="button"
                  onClick={triggerFileInput}
                  className="rounded-full px-8 py-6 text-base font-semibold shadow-md"
                >
                  + Chọn file
                </Button>
              </>
            ) : (
              <>
                <div className="bg-background p-4 rounded-full shadow-sm mb-6 border border-border text-primary">
                  <FileAudio className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold text-card-foreground mb-2 max-w-md text-center truncate">
                  {selectedFile.name}
                </h3>
                <p className="text-muted-foreground text-sm mb-8 text-center max-w-sm">
                  Kích thước: {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedFile(null)}
                    className="rounded-full px-6 py-6 border-border"
                    disabled={isPending}
                  >
                    Đổi file khác
                  </Button>
                  <Button
                    type="submit"
                    className="rounded-full px-8 py-6 text-base font-semibold shadow-md"
                    disabled={isPending}
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Đang tải lên...
                      </>
                    ) : (
                      "Xác nhận tải lên"
                    )}
                  </Button>
                </div>
              </>
            )}

            <input
              ref={fileInputRef}
              id="file"
              type="file"
              accept="audio/*, video/*, .mp4, .mov"
              onChange={handleFileChange}
              className="hidden"
            />

            {fileError && (
              <p className="text-destructive text-sm font-medium mt-6">{fileError}</p>
            )}
          </div>
        </div>
      </div>
      
      {/* Badges/Footer */}
      <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
        <div className="flex items-center gap-2 bg-card px-4 py-2 rounded-full text-sm font-medium shadow-sm border border-border text-emerald-500">
          <div className="bg-emerald-500/20 p-1 rounded-full"><div className="bg-emerald-500 w-2 h-2 rounded-full"></div></div>
          Nhanh chóng & Tiện lợi
        </div>
        <div className="flex items-center gap-2 bg-card px-4 py-2 rounded-full text-sm font-medium shadow-sm border border-border text-amber-500">
          🏆 Hỗ trợ MP4, MOV, MP3, WAV
        </div>
        <div className="flex items-center gap-2 bg-card px-4 py-2 rounded-full text-sm font-medium shadow-sm border border-border text-primary">
          🌐 Lưu trữ đám mây
        </div>
      </div>
    </form>
  );
}
