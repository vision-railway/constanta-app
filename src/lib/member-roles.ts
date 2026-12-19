export const memberRoles = ["owner", "editor", "viewer"] as const;

export type MemberRole = (typeof memberRoles)[number];

export const memberRoleLabels: Record<MemberRole, string> = {
  owner: "владелец",
  editor: "редактор",
  viewer: "наблюдатель",
};
