import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { MeetingMinutesPdfResponse, PdfPreviewState } from "./types";

interface PdfStoreActions {
  setSelectedMeetingRecordId: (meetingRecordId: string) => void;
  setActivePdf: (pdf: MeetingMinutesPdfResponse | null) => void;
  setPreviewOpen: (isOpen: boolean) => void;
  openPreviewWithPdf: (
    meetingRecordId: string,
    pdf: MeetingMinutesPdfResponse | null
  ) => void;
  resetPdfState: () => void;
}

const initialState: PdfPreviewState = {
  selectedMeetingRecordId: "",
  activePdf: null,
  isPreviewOpen: false,
};

export const usePdfStore = create<PdfPreviewState & PdfStoreActions>()(
  devtools(
    (set) => ({
      ...initialState,

      setSelectedMeetingRecordId: (selectedMeetingRecordId) =>
        set({ selectedMeetingRecordId }),

      setActivePdf: (activePdf) => set({ activePdf }),

      setPreviewOpen: (isPreviewOpen) => set({ isPreviewOpen }),

      openPreviewWithPdf: (selectedMeetingRecordId, activePdf) =>
        set({
          selectedMeetingRecordId,
          activePdf,
          isPreviewOpen: true,
        }),

      resetPdfState: () => set(initialState),
    }),
    { name: "pdf-store" }
  )
);
