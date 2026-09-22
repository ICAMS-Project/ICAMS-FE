export const API_ENDPOINTS = {
    AUTH: {
        LOGIN: "/api/auth/login",
    REGISTER: "/api/users",
    LOGOUT: "/api/auth/logout",
    REFRESH: "/api/auth/refresh",
    },
    SPEAKERS: {
        BASE: "/speakers",
        BY_ID: (id: string | number) => `/speakers/${id}`,
        UPDATE: (id: string | number) => `/speakers/${id}`,
        DELETE: (id: string | number) => `/speakers/${id}`,
    },
    VOICE_SAMPLES: {
        BASE: "/voice-samples",
        BY_ID: (id: string | number) => `/voice-samples/${id}`,
        UPLOAD: "/voice-samples/upload-sample",
        DELETE: (id: string | number) => `/voice-samples/${id}`,
    },
    AUDIO_UPLOADS: {
        BASE: "/audio-uploads",
        BY_ID: (id: string | number) => `/audio-uploads/${id}`,
        UPLOAD: "/audio-uploads/upload-meeting",
        DELETE: (id: string | number) => `/audio-uploads/${id}`,
    },
    AUDIO_UPLOAD_SPEAKERS: {
        BASE: "/audio-upload-speakers",
        BY_AUDIO_UPLOAD: (id: string | number) => `/audio-upload-speakers/audio-upload/${id}`,
        BY_SPEAKER: (id: string | number) => `/audio-upload-speakers/speaker/${id}`,
        DELETE: (audioId: string | number, speakerId: string | number) => `/audio-upload-speakers/${audioId}/${speakerId}`,
    },
    AUDIO_SEGMENTS: {
        BASE: "/audio-segments",
        BY_ID: (id: string | number) => `/audio-segments/${id}`,
        UPDATE: (id: string | number) => `/audio-segments/${id}`,
        DELETE: (id: string | number) => `/audio-segments/${id}`,
        DISPATCH_QUEUE: "/audio-segments/dispatch-queue",
        IDENTIFY_ALL: (audioUploadId: string | number) => `/audio-segments/upload/${audioUploadId}/identify-all`,
    },
    TRANSCRIPTS: {
        BASE: "/transcripts",
        BY_ID: (id: string | number) => `/transcripts/${id}`,
        UPDATE: (id: string | number) => `/transcripts/${id}`,
        DELETE: (id: string | number) => `/transcripts/${id}`,
        SEND_STT_ALL: (audioUploadId: string | number) => `/transcripts/send-stt-all/${audioUploadId}`,
    },
    MEETING_MINUTES: {
        BASE: "/meeting-minutes",
        BY_ID: (id: string | number) => `/meeting-minutes/${id}`,
        GENERATE: (audioUploadId: string | number) => `/meeting-minutes/audio-upload/${audioUploadId}`,
        UPDATE: (id: string | number) => `/meeting-minutes/${id}`,
        DELETE: (id: string | number) => `/meeting-minutes/${id}`,
    }
}

export const QUERY_KEYS = {
    SPEAKERS: ["speakers"],
    SPEAKER_DETAIL: (id: string | number) => ["speaker", id],
    VOICE_SAMPLES: ["voice-samples"],
    VOICE_SAMPLE_DETAIL: (id: string | number) => ["voice-sample", id],
    AUDIO_UPLOADS: ["audio-uploads"],
    AUDIO_UPLOAD_DETAIL: (id: string | number) => ["audio-upload", id],
    AUDIO_UPLOAD_SPEAKERS: (id: string | number) => ["audio-upload-speakers", id],
    SPEAKER_AUDIO_UPLOADS: (id: string | number) => ["speaker-audio-uploads", id],
    AUDIO_SEGMENTS: ["audio-segments"],
    AUDIO_SEGMENT_DETAIL: (id: string | number) => ["audio-segment", id],
    TRANSCRIPTS: ["transcripts"],
    TRANSCRIPT_DETAIL: (id: string | number) => ["transcript", id],
    MEETING_MINUTES: ["meeting-minutes"],
    MEETING_MINUTE_DETAIL: (id: string | number) => ["meeting-minute", id],
}