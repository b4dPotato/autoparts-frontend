'use server';

import 'server-only';

import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {limitAdminMutation, requireAdminSession} from '@/server/admin/auth';
import {deleteLeadById} from '@/server/leads/repository';
import {securityEvent} from '@/server/security/events';

const leadIdSchema = z.string().uuid();

export async function deleteLeadAction(untrustedLeadId: string) {
  await requireAdminSession();
  await limitAdminMutation();

  const leadId = leadIdSchema.safeParse(untrustedLeadId);
  if (!leadId.success) {
    throw new Error('Invalid lead identifier');
  }

  await deleteLeadById(leadId.data);
  securityEvent('lead.deleted');
  revalidatePath('/admin/leads');
}
