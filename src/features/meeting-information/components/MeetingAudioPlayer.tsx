import React, { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Download,
  Music,
  Clock,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useTranslation } from "@/shared/i18n";
import { formatDuration } from "../utils/audio";

interface MeetingAudioPlayerProps {
  src: string;
  title?: string;
  fileSize?: string;
  duration?: number; // Duration in seconds from backend
  uploadedBy?: string;
  uploadedAt?: string;
  variant?: "card" | "compact" | "minimal";
  className?: string;
  autoPlay?: boolean;
  seekTime?: number | null;
}

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export const MeetingAudioPlayer: React.FC<MeetingAudioPlayerProps> = ({
  src,
  title: rawTitle,
  fileSize,
  duration: initialDuration = 0,
  uploadedBy,
  uploadedAt,
  variant = "card",
  className = "",
  autoPlay = false,
  seekTime,
}) => {
  const { tr, isEnglish } = useTranslation();
  const title = rawTitle || tr("Bản ghi âm cuộc họp", "Meeting Recording");
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const duration = audioDuration > 0 ? audioDuration : initialDuration;
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isSeeking, setIsSeeking] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Handle external seek requests
  useEffect(() => {
    if (typeof seekTime === "number" && !isNaN(seekTime) && audioRef.current) {
      audioRef.current.currentTime = seekTime;
      setCurrentTime(seekTime);
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  }, [seekTime]);

  // Audio event listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        setAudioDuration(Math.floor(audio.duration));
      }
      setHasError(false);
    };

    const handleTimeUpdate = () => {
      if (!isSeeking) {
        setCurrentTime(audio.currentTime);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    const handleError = () => {
      console.warn("Audio load error:", audio.error);
      setHasError(true);
      setIsPlaying(false);
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, [isSeeking]);

  // Handle play/pause
  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.error("Audio playback error:", err);
          setHasError(true);
        });
    }
  };

  // Skip forward / backward
  const handleSkip = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const newTime = Math.min(Math.max(audio.currentTime + seconds, 0), duration || audio.duration || 99999);
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Seek bar
  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
  };

  const handleSeekCommit = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = currentTime;
    }
    setIsSeeking(false);
  };

  // Speed change
  const handleSpeedToggle = () => {
    const currentIndex = PLAYBACK_SPEEDS.indexOf(playbackSpeed);
    const nextIndex = (currentIndex + 1) % PLAYBACK_SPEEDS.length;
    const nextSpeed = PLAYBACK_SPEEDS[nextIndex];
    setPlaybackSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  // Volume
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    setIsMuted(newVol === 0);
    if (audioRef.current) {
      audioRef.current.volume = newVol;
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    if (isMuted) {
      audioRef.current.volume = volume || 0.85;
      setIsMuted(false);
    } else {
      audioRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  // Progress percentage
  const effectiveDuration = duration > 0 ? duration : 1;
  const progressPercent = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

  // Compact variant (For Quick View Modal or inline rows)
  if (variant === "compact" || variant === "minimal") {
    return (
      <div className={`p-3 rounded-2xl bg-muted/40 border border-border/80 flex flex-col gap-2 ${className}`}>
        <audio ref={audioRef} src={src} preload="metadata" autoPlay={autoPlay} />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={togglePlay}
              className="size-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-xs hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              {isPlaying ? <Pause className="size-4" /> : <Play className="size-4 ml-0.5" />}
            </button>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate max-w-[200px]" title={title}>
                {title}
              </p>
              <p className="text-[10px] text-muted-foreground font-mono">
                {formatDuration(currentTime)} / {formatDuration(duration)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleSpeedToggle}
              className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-muted hover:bg-muted/80 text-foreground border border-border transition-colors cursor-pointer"
              title={tr("Tốc độ phát", "Playback speed")}
            >
              {playbackSpeed}x
            </button>
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              download={title}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title={tr("Tải file âm thanh", "Download audio file")}
            >
              <Download className="size-3.5" />
            </a>
          </div>
        </div>

        {/* Progress Slider */}
        <div className="flex items-center gap-2">
          <input
            type="range"
            min="0"
            max={effectiveDuration}
            step="1"
            value={currentTime}
            onMouseDown={() => setIsSeeking(true)}
            onTouchStart={() => setIsSeeking(true)}
            onChange={handleSeekChange}
            onMouseUp={handleSeekCommit}
            onTouchEnd={handleSeekCommit}
            className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
          />
        </div>
      </div>
    );
  }

  // Full Rich Card Variant (For Meeting Detail page & Workflow)
  return (
    <div
      className={`rounded-3xl border border-border/80 bg-linear-to-b from-card via-card to-muted/20 p-5 sm:p-6 shadow-sm space-y-4 transition-all ${className}`}
    >
      <audio ref={audioRef} src={src} preload="metadata" autoPlay={autoPlay} />

      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/60">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-indigo-600 text-white shadow-md">
            <Music className="size-6" />
            {isPlaying && (
              <span className="absolute -top-1 -right-1 flex size-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full size-3.5 bg-emerald-500 border-2 border-card" />
              </span>
            )}
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-bold text-sm sm:text-base text-foreground truncate max-w-[260px] sm:max-w-md" title={title}>
                {title}
              </h4>
            </div>

            <p className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
              {uploadedBy && (
                <span>
                  {tr("Tải lên bởi:", "Uploaded by:")} <strong className="text-foreground font-semibold">{uploadedBy}</strong>
                </span>
              )}
              {fileSize && (
                <>
                  <span>•</span>
                  <span>{fileSize}</span>
                </>
              )}
              {uploadedAt && (
                <>
                  <span>•</span>
                  <span>
                    {new Date(uploadedAt).toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right Actions: Direct Link & Download */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="text-xs h-8 rounded-xl gap-1.5 border-border hover:bg-muted"
          >
            <a href={src} target="_blank" rel="noopener noreferrer" download={title} title={tr("Tải file âm thanh về máy", "Download audio file")}>
              <Download className="size-3.5" />
              <span className="hidden sm:inline">{tr("Tải file", "Download")}</span>
            </a>
          </Button>

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="size-8 rounded-xl text-muted-foreground hover:text-foreground"
            title={tr("Mở link trực tiếp trong tab mới", "Open direct link in new tab")}
          >
            <a href={src} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
        </div>
      </div>

      {/* Animated Soundwave Visualizer Bars */}
      <div className="flex items-center justify-center gap-1 py-1 h-8 px-2 overflow-hidden select-none opacity-80">
        {Array.from({ length: 36 }).map((_, i) => {
          // Dynamic wave height based on playing state & position
          const waveHeight = isPlaying
            ? Math.max(15, Math.sin((i + currentTime * 3) * 0.45) * 45 + 50)
            : 20 + ((i * 7) % 25);

          const isPassed = (i / 36) * 100 <= progressPercent;

          return (
            <span
              key={i}
              className={`w-1 rounded-full transition-all duration-150 ${
                isPassed
                  ? "bg-blue-600 dark:bg-blue-400"
                  : "bg-muted-foreground/30 dark:bg-muted-foreground/20"
              }`}
              style={{ height: `${waveHeight}%` }}
            />
          );
        })}
      </div>

      {/* Progress & Time Slider */}
      <div className="space-y-1.5">
        <div className="relative group flex items-center">
          <input
            type="range"
            min="0"
            max={effectiveDuration}
            step="0.5"
            value={currentTime}
            onMouseDown={() => setIsSeeking(true)}
            onTouchStart={() => setIsSeeking(true)}
            onChange={handleSeekChange}
            onMouseUp={handleSeekCommit}
            onTouchEnd={handleSeekCommit}
            className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-blue-600 dark:accent-blue-400 transition-all focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between text-xs font-mono font-medium text-muted-foreground pt-0.5">
          <span className="text-foreground font-semibold">{formatDuration(currentTime)}</span>
          <div className="flex items-center gap-1.5 text-[11px]">
            <Clock className="size-3 text-muted-foreground" />
            <span>{tr("Thời lượng:", "Duration:")} {formatDuration(duration)}</span>
          </div>
        </div>
      </div>

      {/* Controls Bar: Playback, Speed, Volume */}
      <div className="flex items-center justify-between gap-3 pt-1">
        {/* Playback Buttons */}
        <div className="flex items-center gap-2">
          {/* Skip -10s */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => handleSkip(-10)}
            className="size-9 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title={tr("Lùi 10 giây", "Rewind 10s")}
          >
            <RotateCcw className="size-4" />
          </Button>

          {/* Main Play/Pause Button */}
          <button
            type="button"
            onClick={togglePlay}
            className="size-11 sm:size-12 rounded-2xl bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white flex items-center justify-center shadow-md hover:shadow-lg active:scale-95 transition-all cursor-pointer"
            title={isPlaying ? tr("Tạm dừng", "Pause") : tr("Phát ghi âm", "Play recording")}
          >
            {isPlaying ? (
              <Pause className="size-5.5" />
            ) : (
              <Play className="size-5.5 ml-0.5" />
            )}
          </button>

          {/* Skip +10s */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => handleSkip(10)}
            className="size-9 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title={tr("Tua tới 10 giây", "Forward 10s")}
          >
            <RotateCw className="size-4" />
          </Button>
        </div>

        {/* Speed & Volume Controls */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          {/* Speed Toggle */}
          <button
            type="button"
            onClick={handleSpeedToggle}
            className="px-2.5 py-1 rounded-xl text-xs font-bold font-mono bg-muted/60 hover:bg-muted text-foreground border border-border/80 transition-colors cursor-pointer"
            title={tr("Nhấp để thay đổi tốc độ phát", "Click to change playback speed")}
          >
            {playbackSpeed}x
          </button>

          {/* Volume Control */}
          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              title={isMuted ? tr("Bật âm thanh", "Unmute") : tr("Tắt âm thanh", "Mute")}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="size-4 text-destructive" />
              ) : (
                <Volume2 className="size-4" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-16 lg:w-20 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-blue-600"
              title={`${tr("Âm lượng:", "Volume:")} ${Math.round((isMuted ? 0 : volume) * 100)}%`}
            />
          </div>
        </div>
      </div>

      {hasError && (
        <div className="p-3 rounded-2xl bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-center justify-between gap-2">
          <span>{tr("Không thể phát bản ghi âm trực tiếp qua trình duyệt (Link có thể đã hết hạn).", "Cannot play recording directly in browser (link may have expired).")}</span>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-bold shrink-0 hover:opacity-80"
          >
            {tr("Tải về để nghe", "Download to listen")}
          </a>
        </div>
      )}
    </div>
  );
};
