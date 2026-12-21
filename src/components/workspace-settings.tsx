"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useState } from "react";
import {
  cancelInvite,
  deleteWorkspace,
  inviteMember,
  leaveWorkspace,
  removeMember,
  updateMemberRole,
  updateWorkspaceSettings,
  type WorkspaceActionState,
} from "@/app/actions/workspaces";
import { Dialog } from "@/components/dialog";
import { TrashIcon } from "@/components/icons";
import {
  type MemberRole,
  memberRoleLabels,
  memberRoles,
} from "@/lib/member-roles";

export type WorkspaceSettingsMember = {
  user_id: string;
  username: string;
  role: MemberRole;
};

export type WorkspaceSettingsInvite = {
  id: number;
  username: string;
  role: MemberRole;
};

const inputClass =
  "rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

const primaryButtonClass =
  "rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300";

const secondaryButtonClass =
  "rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800";

const iconButtonClass =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-red-950/40 dark:hover:text-red-400";

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm text-red-600">
      {message}
    </p>
  );
}

function SettingsForm({
  workspace,
}: {
  workspace: {
    id: number;
    name: string;
    description: string;
    editors_can_publish: boolean;
  };
}) {
  const [state, formAction, pending] = useActionState<
    WorkspaceActionState,
    FormData
  >(updateWorkspaceSettings, undefined);
  const nameId = useId();
  const descriptionId = useId();
  const publishId = useId();

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="workspace_id" value={workspace.id} />
      <div className="space-y-1.5">
        <label htmlFor={nameId} className="block text-sm font-medium">
          Отображаемое название
        </label>
        <input
          id={nameId}
          name="name"
          required
          maxLength={100}
          defaultValue={workspace.name}
          className={`${inputClass} w-full`}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor={descriptionId} className="block text-sm font-medium">
          Описание
        </label>
        <textarea
          id={descriptionId}
          name="description"
          rows={3}
          maxLength={2000}
          defaultValue={workspace.description}
          className={`${inputClass} w-full`}
        />
      </div>
      <label
        htmlFor={publishId}
        className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
      >
        <input
          id={publishId}
          type="checkbox"
          name="editors_can_publish"
          defaultChecked={workspace.editors_can_publish}
          className="mt-0.5 size-4 shrink-0 accent-zinc-900 dark:accent-zinc-100"
        />
        <span>
          <span className="block text-sm font-medium">
            Редакторы могут публиковать коллекции
          </span>
          <span className="block text-xs text-zinc-500 dark:text-zinc-400">
            Если снять галочку, публиковать и снимать с публикации сможет только
            владелец.
          </span>
        </span>
      </label>
      <ErrorText message={state?.error} />
      {state?.success && (
        <p className="text-sm text-emerald-600">Настройки сохранены.</p>
      )}
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {pending ? "Сохранение…" : "Сохранить"}
      </button>
    </form>
  );
}

function MemberRow({
  workspaceId,
  member,
  canManage,
  isSelf,
}: {
  workspaceId: number;
  member: WorkspaceSettingsMember;
  canManage: boolean;
  isSelf: boolean;
}) {
  const [roleState, roleAction, rolePending] = useActionState<
    WorkspaceActionState,
    FormData
  >(updateMemberRole, undefined);
  const [removeState, removeAction, removePending] = useActionState<
    WorkspaceActionState,
    FormData
  >(removeMember, undefined);
  const [roleValue, setRoleValue] = useState(member.role);
  const router = useRouter();
  const roleId = useId();

  useEffect(() => {
    setRoleValue(member.role);
  }, [member.role]);

  useEffect(() => {
    if (roleState?.success || removeState?.success) router.refresh();
  }, [roleState?.success, removeState?.success, router]);

  if (!canManage) {
    return (
      <li className="flex items-center justify-between gap-3 px-4 py-3">
        <span className="min-w-0 truncate text-sm font-medium">
          {member.username}
          {isSelf && (
            <span className="ml-1.5 text-xs font-normal text-zinc-500">
              (вы)
            </span>
          )}
        </span>
        <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
          {memberRoleLabels[member.role]}
        </span>
      </li>
    );
  }

  return (
    <li className="space-y-2 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {member.username}
          {isSelf && (
            <span className="ml-1.5 text-xs font-normal text-zinc-500">
              (вы)
            </span>
          )}
        </span>
        <form action={roleAction} className="flex items-center gap-2">
          <input type="hidden" name="workspace_id" value={workspaceId} />
          <input type="hidden" name="user_id" value={member.user_id} />
          <label htmlFor={roleId} className="sr-only">
            Роль участника {member.username}
          </label>
          <select
            id={roleId}
            name="role"
            value={roleValue}
            onChange={(event) => setRoleValue(event.target.value as MemberRole)}
            className={`${inputClass} py-1.5`}
          >
            {memberRoles.map((role) => (
              <option key={role} value={role}>
                {memberRoleLabels[role]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={rolePending}
            className={secondaryButtonClass}
          >
            {rolePending ? "…" : "Сохранить"}
          </button>
        </form>
        {!isSelf && (
          <form
            action={removeAction}
            onSubmit={(event) => {
              if (
                !window.confirm(
                  `Удалить участника ${member.username} из пространства?`,
                )
              ) {
                event.preventDefault();
              }
            }}
          >
            <input type="hidden" name="workspace_id" value={workspaceId} />
            <input type="hidden" name="user_id" value={member.user_id} />
            <button
              type="submit"
              disabled={removePending}
              aria-label={`Удалить участника ${member.username}`}
              title="Удалить участника"
              className={iconButtonClass}
            >
              <TrashIcon />
            </button>
          </form>
        )}
      </div>
      <ErrorText message={roleState?.error ?? removeState?.error} />
    </li>
  );
}

function InviteForm({ workspaceId }: { workspaceId: number }) {
  const [state, formAction, pending] = useActionState<
    WorkspaceActionState,
    FormData
  >(inviteMember, undefined);
  const [username, setUsername] = useState("");
  const usernameId = useId();
  const roleId = useId();

  useEffect(() => {
    if (state?.success) setUsername("");
  }, [state?.success]);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="workspace_id" value={workspaceId} />
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1 space-y-1">
          <label htmlFor={usernameId} className="block text-sm font-medium">
            Логин пользователя
          </label>
          <input
            id={usernameId}
            name="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            maxLength={50}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Например, colleague"
            className={`${inputClass} w-full`}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={roleId} className="block text-sm font-medium">
            Роль
          </label>
          <select
            id={roleId}
            name="role"
            defaultValue="editor"
            className={inputClass}
          >
            {memberRoles.map((role) => (
              <option key={role} value={role}>
                {memberRoleLabels[role]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Отправка…" : "Пригласить"}
        </button>
      </div>
      <ErrorText message={state?.error} />
      {state?.success && (
        <p className="text-sm text-emerald-600">Приглашение отправлено.</p>
      )}
    </form>
  );
}

function InviteRow({
  workspaceId,
  invite,
}: {
  workspaceId: number;
  invite: WorkspaceSettingsInvite;
}) {
  const [state, formAction, pending] = useActionState<
    WorkspaceActionState,
    FormData
  >(cancelInvite, undefined);

  return (
    <li className="space-y-1 px-4 py-2.5">
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1 truncate text-sm">
          {invite.username}
        </span>
        <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
          {memberRoleLabels[invite.role]} · ожидает ответа
        </span>
        <form
          action={formAction}
          onSubmit={(event) => {
            if (
              !window.confirm(`Отменить приглашение для ${invite.username}?`)
            ) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="workspace_id" value={workspaceId} />
          <input type="hidden" name="invite_id" value={invite.id} />
          <button
            type="submit"
            disabled={pending}
            aria-label={`Отменить приглашение для ${invite.username}`}
            title="Отменить приглашение"
            className={iconButtonClass}
          >
            <TrashIcon />
          </button>
        </form>
      </div>
      <ErrorText message={state?.error} />
    </li>
  );
}

function LeaveForm({
  workspaceId,
  disabled,
  disabledReason,
}: {
  workspaceId: number;
  disabled: boolean;
  disabledReason?: string;
}) {
  const [state, formAction, pending] = useActionState<
    WorkspaceActionState,
    FormData
  >(leaveWorkspace, undefined);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (
          !window.confirm(
            "Выйти из пространства? Доступ к его материалам пропадёт.",
          )
        ) {
          event.preventDefault();
        }
      }}
      className="space-y-2 border-t border-zinc-200 pt-5 dark:border-zinc-800"
    >
      <input type="hidden" name="workspace_id" value={workspaceId} />
      <h2 className="text-lg font-semibold">Выход из пространства</h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {disabled
          ? (disabledReason ??
            "Вы единственный владелец. Сначала назначьте другого владельца.")
          : "Вы перестанете видеть материалы пространства. Вернуться можно по новому приглашению."}
      </p>
      <ErrorText message={state?.error} />
      <button
        type="submit"
        disabled={pending || disabled}
        className="rounded-md border border-red-300 px-3.5 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
      >
        {pending ? "Выход…" : "Выйти из пространства"}
      </button>
    </form>
  );
}

function DeleteWorkspaceDialog({
  workspace,
  onClose,
}: {
  workspace: { id: number; name: string; slug: string };
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<
    WorkspaceActionState,
    FormData
  >(deleteWorkspace, undefined);
  const [confirmation, setConfirmation] = useState("");
  const titleId = useId();
  const inputId = useId();

  const closeIfIdle = () => {
    if (!pending) onClose();
  };

  return (
    <Dialog
      onClose={closeIfIdle}
      labelledBy={titleId}
      panelClassName="max-w-md"
    >
      <form action={formAction} className="space-y-5">
        <h2 id={titleId} className="pr-8 text-lg font-semibold">
          Удалить пространство?
        </h2>
        <input type="hidden" name="workspace_id" value={workspace.id} />
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Пространство «{workspace.name}» и все его материалы, коллекции,
          участники и приглашения будут удалены. Действие нельзя отменить.
        </p>
        <div className="space-y-1">
          <label htmlFor={inputId} className="block text-sm font-medium">
            Введите{" "}
            <span className="font-mono font-semibold">{workspace.slug}</span>{" "}
            для подтверждения
          </label>
          <input
            id={inputId}
            name="confirm_name"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
            className={`${inputClass} w-full`}
          />
        </div>
        <ErrorText message={state?.error} />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={closeIfIdle}
            disabled={pending}
            className={secondaryButtonClass}
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={pending || confirmation.trim() !== workspace.slug}
            className="rounded-md bg-red-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          >
            {pending ? "Удаление…" : "Удалить пространство"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function DeleteWorkspaceForm({
  workspace,
}: {
  workspace: { id: number; name: string; slug: string };
}) {
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-2 border-t border-red-200 pt-5 dark:border-red-900">
      <h2 className="text-lg font-semibold">Удаление пространства</h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Пространство и все его материалы будут удалены. Это действие нельзя
        отменить.
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md border border-red-300 px-3.5 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
      >
        Удалить пространство
      </button>
      {open && (
        <DeleteWorkspaceDialog
          workspace={workspace}
          onClose={() => setOpen(false)}
        />
      )}
    </section>
  );
}

export function WorkspaceSettings({
  workspace,
  currentUserId,
  canManage,
  members,
  invites,
}: {
  workspace: {
    id: number;
    name: string;
    slug: string;
    description: string;
    editors_can_publish: boolean;
  };
  currentUserId: string;
  canManage: boolean;
  members: WorkspaceSettingsMember[];
  invites: WorkspaceSettingsInvite[];
}) {
  const ownerCount = members.filter((member) => member.role === "owner").length;
  const isSoleOwner =
    canManage &&
    ownerCount === 1 &&
    members.some(
      (member) => member.user_id === currentUserId && member.role === "owner",
    );

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          Участники
          <span className="ml-2 text-sm font-normal text-zinc-500">
            {members.length}
          </span>
        </h2>
        <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {members.map((member) => (
            <MemberRow
              key={member.user_id}
              workspaceId={workspace.id}
              member={member}
              canManage={canManage}
              isSelf={member.user_id === currentUserId}
            />
          ))}
        </ul>
      </section>

      {canManage && (
        <>
          <section className="space-y-4 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <h2 className="text-lg font-semibold">Пригласить участника</h2>
            <InviteForm workspaceId={workspace.id} />
          </section>

          {invites.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Ожидают ответа</h2>
              <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                {invites.map((invite) => (
                  <InviteRow
                    key={invite.id}
                    workspaceId={workspace.id}
                    invite={invite}
                  />
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-4 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <h2 className="text-lg font-semibold">Настройки пространства</h2>
            <SettingsForm workspace={workspace} />
          </section>
        </>
      )}

      <LeaveForm workspaceId={workspace.id} disabled={isSoleOwner} />

      {canManage && (
        <DeleteWorkspaceForm
          workspace={{
            id: workspace.id,
            name: workspace.name,
            slug: workspace.slug,
          }}
        />
      )}
    </div>
  );
}
