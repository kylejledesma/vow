import { prisma } from '../db.js';
import type { PolicyMember } from '../policy/index.js';
import type { AuthedMember } from './sessions.js';

export async function toPolicyMember(member: AuthedMember): Promise<PolicyMember> {
  const teams = await prisma.teamMember.findMany({
    where: { memberId: member.id },
    select: { teamId: true },
  });
  return {
    id: member.id,
    isAdmin: member.isAdmin,
    isMusicMaster: member.isMusicMaster,
    teamIds: teams.map((t) => t.teamId),
  };
}
