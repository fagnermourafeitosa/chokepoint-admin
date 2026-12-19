import { HttpError } from '../../api/http-client';
import { roleLabels, type Role } from './roles';

// The reason that a refused action shows near it (Admin 074 criteria 6 and 8).
export function refusalMessage(error: unknown): string {
  if (error instanceof HttpError) {
    if (error.code === 'cannot_change_self') return 'You cannot change or remove your own role.';
    if (error.status === 403) return 'You cannot do this. Only a superadmin changes, removes or invites an admin or a superadmin.';
    if (error.status === 404) return 'This person or invitation is no longer in the workspace. The list was refreshed.';
  }
  return 'The change could not be saved. Try again.';
}

// The reason of one address refused by Invite people (criterion 3).
export function inviteRefusal(reason: string, role: Role): string {
  if (reason === 'already_member') return 'already belongs to the workspace';
  if (reason === 'already_invited') return 'already has an open invitation';
  if (reason === 'invalid') return 'is not a valid e-mail address';
  if (reason === 'not_sent') return 'could not get the e-mail; try again';
  return `could not be invited as ${roleLabels[role]}`;
}

// The addresses of the Email addresses field: separated by a comma, a semicolon or a new line.
export const parseEmails = (text: string) => [...new Set(text.split(/[\s,;]+/).map(e => e.trim().toLowerCase()).filter(Boolean))];
