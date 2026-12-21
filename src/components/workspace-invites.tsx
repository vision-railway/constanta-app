"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId } from "react";
import {
  respondInvite,
  type WorkspaceActionState,
} from "@/app/actions/workspaces";
import { type MemberRole, memberRoleLabels } from "@/lib/member-roles";

export type PendingInvite = {
  id: number;
  role: MemberRole;
  workspace: { name: string; slug: string };
};

function InviteRow({ invite }: { invite: PendingInvite }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<
    WorkspaceActionState,
    FormData
  >(respondInvite, undefined);
  const errorId = useId();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <li className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{invite.workspace.name}</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            /{invite.workspace.slug} · роль: {memberRoleLabels[invite.role]}
          </p>
        </div>
        <form action={formAction} className="flex shrink-0 gap-2">
          <input type="hidden" name="invite_id" value={invite.id} />
          <button
            type="submit"
            name="decision"
            value="decline"
            disabled={pending}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Отклонить
          </button>
          <button
            type="submit"
            name="decision"
            value="accept"
            disabled={pending}
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {pending ? "Подождите…" : "Принять"}
          </button>
        </form>
      </div>
      {state?.error && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-red-600">
          {state.error}
        </p>
      )}
    </li>
  );
}

export function WorkspaceInvites({ invites }: { invites: PendingInvite[] }) {
  if (invites.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Приглашения</h2>
      <ul className="space-y-3">
        {invites.map((invite) => (
          <InviteRow key={invite.id} invite={invite} />
        ))}
      </ul>
    </section>
  );
}
