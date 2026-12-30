"use client";

import { useActionState, useId, useState, useTransition } from "react";
import {
  assignSuperAdminAction,
  setGlobalRoleAction,
  setUserSuspensionAction,
  type UserAdminActionState,
} from "@/app/dashboard/users/user-admin-actions";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import { USER_ROLE_LABELS } from "@/components/users/role-labels";

const initialState: UserAdminActionState = { success: false, message: "" };

const ROLE_OPTIONS = ["league_admin", "team_admin", "coach", "referee", "viewer"] as const;

function Feedback({ message, success }: { message: string; success: boolean }) {
  if (!message) return null;
  return (
    <span role="status" className={`block text-xs ${success ? "text-emerald-700" : "text-red-700"}`}>
      {message}
    </span>
  );
}

interface RoleControlsProps {
  targetUserId: string;
  currentRole: string;
  isSelf: boolean;
}

export function UserRoleControls({ targetUserId, currentRole, isSelf }: RoleControlsProps) {
  const [state, formAction, isPending] = useActionState(setGlobalRoleAction, initialState);
  const [superState, superFormAction, superPending] = useActionState(
    assignSuperAdminAction,
    initialState
  );
  const [showSuperForm, setShowSuperForm] = useState(false);
  const confirmId = useId();

  if (currentRole === "super_admin") {
    return (
      <span className="block max-w-52 text-xs text-gray-600">
        Este rol no se puede cambiar desde el panel
      </span>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <form action={formAction} className="flex flex-nowrap items-center gap-1.5">
        <input type="hidden" name="targetUserId" value={targetUserId} />
        <select
          name="newRole"
          aria-label="Rol global"
          defaultValue={currentRole}
          disabled={isPending}
          className="min-h-11 min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700 disabled:opacity-50 md:min-h-0"
        >
          {ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {USER_ROLE_LABELS[r]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 whitespace-nowrap rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors duration-150 hover:bg-gray-50 disabled:opacity-50 md:min-h-0"
        >
          {isPending ? "Aplicando…" : "Aplicar"}
        </button>
      </form>
      <Feedback message={state.message} success={state.success} />

      {!isSelf ? (
        showSuperForm ? (
          <form action={superFormAction} className="flex max-w-60 flex-col gap-1.5 rounded-lg border border-red-200 bg-red-50 p-2">
            <input type="hidden" name="targetUserId" value={targetUserId} />
            <label htmlFor={confirmId} className="text-xs font-medium text-red-800">
              Confirmación requerida: escribe ASIGNAR SUPER_ADMIN
            </label>
            <input
              id={confirmId}
              name="confirmPhrase"
              autoComplete="off"
              className="min-h-11 rounded-lg border border-red-200 bg-white px-2 py-1 text-xs md:min-h-0"
              placeholder="ASIGNAR SUPER_ADMIN"
            />
            <div className="flex gap-1.5">
              <button
                type="submit"
                disabled={superPending}
                className="min-h-11 rounded-lg bg-red-700 px-3 py-1 text-xs font-medium text-white transition-colors duration-150 hover:bg-red-800 disabled:opacity-50 md:min-h-0"
              >
                {superPending ? "Confirmando…" : "Confirmar"}
              </button>
              <button
                type="button"
                onClick={() => setShowSuperForm(false)}
                className="min-h-11 rounded-lg border border-gray-200 bg-white px-3 py-1 text-xs text-gray-600 md:min-h-0"
              >
                Cancelar
              </button>
            </div>
            <Feedback message={superState.message} success={superState.success} />
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setShowSuperForm(true)}
            className="inline-flex min-h-11 items-center whitespace-nowrap text-left text-xs font-medium text-red-700 hover:underline md:min-h-0"
          >
            Hacer superadministrador…
          </button>
        )
      ) : null}
    </div>
  );
}

interface SuspensionControlsProps {
  targetUserId: string;
  isSuspended: boolean;
}

export function UserSuspensionControls({ targetUserId, isSuspended }: SuspensionControlsProps) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ message: string; success: boolean } | null>(null);
  const { confirm, confirmDialog } = useConfirmDialog();

  async function toggle() {
    const confirmed = await confirm(
      isSuspended
        ? {
            message: "¿Rehabilitar esta cuenta? El usuario recuperará acceso al panel.",
            confirmLabel: "Rehabilitar",
            tone: "primary",
          }
        : {
            message:
              "¿Suspender esta cuenta? El usuario perderá acceso al panel la próxima vez que cambie de página.",
            confirmLabel: "Suspender",
          }
    );
    if (!confirmed) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await setUserSuspensionAction(targetUserId, !isSuspended);
      setFeedback({ message: result.message, success: result.success });
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={isPending}
        className={`min-h-11 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 disabled:opacity-50 md:min-h-0 ${
          isSuspended
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
        }`}
      >
        {isPending ? "Guardando…" : isSuspended ? "Rehabilitar" : "Suspender"}
      </button>
      {feedback ? <Feedback message={feedback.message} success={feedback.success} /> : null}
      {confirmDialog}
    </div>
  );
}
