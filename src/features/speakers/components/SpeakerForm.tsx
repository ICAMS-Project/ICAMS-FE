import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { speakerSchema, type SpeakerFormData } from "../schema";
import { Label } from "@/shared/components/ui/label";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { Loader2 } from "lucide-react";

export interface SpeakerFormProps {
  defaultValues?: Partial<SpeakerFormData>;
  onSubmit: (data: SpeakerFormData) => void;
  isPending?: boolean;
  submitLabel?: string;
}

export function SpeakerForm({
  defaultValues,
  onSubmit,
  isPending,
  submitLabel = "Lưu diễn giả",
}: SpeakerFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SpeakerFormData>({
    mode: "onTouched",
    resolver: zodResolver(speakerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      speakerType: "",
      ...defaultValues,
    },
  });

  const handleFormSubmit = (data: SpeakerFormData) => {
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6 max-w-xl">
      {/* Full Name */}
      <div className="space-y-2">
        <Label htmlFor="fullName">Họ và tên *</Label>
        <Input
          id="fullName"
          type="text"
          placeholder="VD: Nguyễn Văn A"
          {...register("fullName")}
          className={errors.fullName ? "border-destructive" : ""}
          required
        />
        {errors.fullName && (
          <p className="text-destructive text-xs">{errors.fullName.message}</p>
        )}
      </div>

      {/* Email */}
      <div className="space-y-2">
        <Label htmlFor="email">Email *</Label>
        <Input
          id="email"
          type="email"
          placeholder="example@gmail.com"
          {...register("email")}
          className={errors.email ? "border-destructive" : ""}
          required
        />
        {errors.email && (
          <p className="text-destructive text-xs">{errors.email.message}</p>
        )}
      </div>

      {/* Speaker Type */}
      <div className="space-y-2">
        <Label htmlFor="speakerType">Loại diễn giả *</Label>
        <Input
          id="speakerType"
          type="text"
          placeholder="VD: Host, Guest"
          {...register("speakerType")}
          className={errors.speakerType ? "border-destructive" : ""}
          required
        />
        {errors.speakerType && (
          <p className="text-destructive text-xs">{errors.speakerType.message}</p>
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
            Đang xử lý...
          </>
        ) : (
          submitLabel
        )}
      </Button>
    </form>
  );
}
