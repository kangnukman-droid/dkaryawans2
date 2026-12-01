/**
 * Interviewer identity is configuration, not engine logic.
 * Visual Handoff V1 supplies "Sarah" as the reference interviewer.
 * Swap this object (or pass `interviewer` to the avatar/scene components)
 * to change the displayed persona without touching any engine/business code.
 */
export interface InterviewerProfile {
  name: string;
  role: string;
}

export const DEFAULT_INTERVIEWER: InterviewerProfile = {
  name: "Sarah",
  role: "Interviewer Sekolah Kehidupan",
};
