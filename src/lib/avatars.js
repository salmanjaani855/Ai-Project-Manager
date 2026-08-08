/** Preset avatar assets available when adding team members. */
export const MEMBER_AVATARS = [
  "/assets/avatar-02.png",
  "/assets/avatar-03.png",
  "/assets/avatar-04.png",
  "/assets/avatar-05.png",
  "/assets/avatar-06.png",
  "/assets/avatar-07.png",
  "/assets/avatar-08.png",
  "/assets/avatar-09.png",
  "/assets/avatar-10.png",
  "/assets/avatar-11.png",
  "/assets/avatar-12.png",
  "/assets/avatar-13.png",
  "/assets/avatar-14.png",
  "/assets/avatar-15.png",
  "/assets/avatar-16.png",
];

export function pickMemberAvatar(index = 0) {
  return MEMBER_AVATARS[Math.abs(index) % MEMBER_AVATARS.length];
}
