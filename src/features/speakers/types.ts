import type { SpeakerFormData } from "./schema";


export interface Speaker {
  id: number;
  fullName: string;
  email: string;
  speakerType: string;
  createdAt: string;
  updatedAt: string;
}

export type SpeakerListResponse = Speaker[];

export interface CreateSpeakerDto {
  fullName: string;
  email: string;
  speakerType: string;
}

export type UpdateSpeakerDto = Partial<CreateSpeakerDto>;

export interface SpeakerFormProps {
  defaultValues?: Partial<SpeakerFormData>;
  onSubmit: (data: SpeakerFormData) => void;
  isPending?: boolean;
  submitLabel?: string;
}
