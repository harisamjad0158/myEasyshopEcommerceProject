import User from '@/lib/models/user';

import { GoogleAuthError, type GoogleIdentity, type GoogleIntent } from './google';

export type ResolvedUser = {
  id: string;
  role: 'user';
  created: boolean;
  linked: boolean;
};

type UserDoc = {
  _id: { toString(): string };
  role: string;
  googleSub?: string;
  avatar?: string;
  save(): Promise<unknown>;
};

const isDuplicateKey = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;

function asUserRole(user: UserDoc): 'user' {
  // Google sign-in never grants or uses administrator rights.
  if (user.role !== 'user') throw new GoogleAuthError('google_admin_not_allowed');
  return 'user';
}

/**
 * Maps a verified Google identity to an EasyShop user.
 *
 * 1. intent=link (signed-in user): attach `sub` to that account, unless the
 *    Google account belongs to someone else or the account already has a
 *    different Google identity.
 * 2. Known `sub`: sign in to that account.
 * 3. Email already used by a local account: refuse (no automatic linking, so a
 *    Google account cannot take over an existing EasyShop account).
 * 4. Otherwise create a new account with role "user" and no password.
 */
export async function resolveGoogleUser(
  identity: GoogleIdentity,
  intent: GoogleIntent,
  linkUserId?: string,
): Promise<ResolvedUser> {
  const bySub = (await User.findOne({ googleSub: identity.sub }).select('+googleSub')) as UserDoc | null;

  if (intent === 'link') {
    if (!linkUserId) throw new GoogleAuthError('google_link_session');
    if (bySub && bySub._id.toString() !== linkUserId) throw new GoogleAuthError('google_already_linked');

    const current = (await User.findById(linkUserId).select('+googleSub')) as UserDoc | null;
    if (!current) throw new GoogleAuthError('google_link_session');
    const role = asUserRole(current);
    if (current.googleSub && current.googleSub !== identity.sub) throw new GoogleAuthError('google_link_conflict');

    if (!current.googleSub) {
      // Atomic write: the conditions checked above (still a normal user, no
      // Google identity yet) are re-checked by MongoDB in the same operation,
      // so a concurrent link or role change cannot slip in between.
      let updated: unknown;
      try {
        updated = await User.findOneAndUpdate(
          { _id: linkUserId, role: 'user', $or: [{ googleSub: { $exists: false } }, { googleSub: null }] },
          { $set: { googleSub: identity.sub } },
          { returnDocument: 'after' },
        );
      } catch (error) {
        if (isDuplicateKey(error)) throw new GoogleAuthError('google_already_linked');
        throw error;
      }
      if (!updated) throw new GoogleAuthError('google_link_conflict');
      if (!current.avatar && identity.picture) {
        // Cosmetic and best effort: only fills an empty avatar.
        await User.updateOne(
          { _id: linkUserId, $or: [{ avatar: { $exists: false } }, { avatar: null }, { avatar: '' }] },
          { $set: { avatar: identity.picture } },
        );
      }
    }
    return { id: current._id.toString(), role, created: false, linked: true };
  }

  if (bySub) {
    const role = asUserRole(bySub);
    if (identity.picture && bySub.avatar !== identity.picture && (!bySub.avatar || bySub.avatar.includes('googleusercontent.com'))) {
      bySub.avatar = identity.picture;
      await bySub.save();
    }
    return { id: bySub._id.toString(), role, created: false, linked: false };
  }

  const byEmail = await User.findOne({ email: identity.email });
  if (byEmail) throw new GoogleAuthError('google_link_required');

  try {
    const created = (await User.create({
      name: identity.name || identity.email.split('@')[0],
      email: identity.email,
      googleSub: identity.sub,
      role: 'user',
      ...(identity.picture ? { avatar: identity.picture } : {}),
    })) as UserDoc;
    return { id: created._id.toString(), role: 'user', created: true, linked: false };
  } catch (error) {
    // A concurrent request created the same email or sub first.
    if (isDuplicateKey(error)) throw new GoogleAuthError('google_link_required');
    throw error;
  }
}
