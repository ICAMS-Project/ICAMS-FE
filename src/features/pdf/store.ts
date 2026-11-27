import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type { MeetingMinutesPdfResponse, PdfPreviewState } from "./types";

interface PdfStoreActions {
  setSelectedMeetingInformationId: (meetingInformationId: string) => void;
  setActivePdf: (pdf: MeetingMinutesPdfResponse | null) => void;
  setPreviewOpen: (isOpen: boolean) => void;
  openPreviewWithPdf: (
    meetingInformationId: string,
    pdf: MeetingMinutesPdfResponse | null
  ) => void;
  resetPdfState: () => void;
}

const initialState: PdfPreviewState = {
  selectedMeetingInformationId: "",
  activePdf: null,
  isPreviewOpen: false,
};

export const usePdfStore = create<PdfPreviewState & PdfStoreActions>()(
  devtools(
    (set) => ({
      ...initialState,

      setSelectedMeetingInformationId: (selectedMeetingInformationId) =>
        set({ selectedMeetingInformationId }),

      setActivePdf: (activePdf) => set({ activePdf }),

      setPreviewOpen: (isPreviewOpen) => set({ isPreviewOpen }),

      openPreviewWithPdf: (selectedMeetingInformationId, activePdf) =>
        set({
          selectedMeetingInformationId,
          activePdf,
          isPreviewOpen: true,
        }),

      resetPdfState: () => set(initialState),
    }),
    { name: "pdf-store" }
  )
);
