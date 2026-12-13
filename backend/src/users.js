import { notify } from './mail.js';
import { User } from './models.js';

const profileFields =
  '-_id firebaseUid displayName email photoURL emailVerified createdAt updatedAt lastLoginAt preferences';

export async function getProfile(req, res) {
  const profile = await User.findOne({ firebaseUid: req.firebaseUser.uid })
    .select(profileFields)
    .lean();
  if (!profile) return res.status(404).json({ error: 'Profile not synced.' });
  return res.json(profile);
}

export async function syncProfile(req, res) {
  const claims = req.firebaseUser;
  const filter = { firebaseUid: claims.uid };
  const fields = { emailVerified: claims.email_verified === true };
  for (const [field, value] of Object.entries({
    displayName: claims.name,
    email: claims.email,
    photoURL: claims.picture,
  })) {
    if (typeof value === 'string') fields[field] = value;
  }
  const update = {
    $set: fields,
    $max: { lastLoginAt: new Date(claims.auth_time * 1000) },
  };
  const options = { returnDocument: 'before', runValidators: true };
  const write = (upsert) =>
    User.findOneAndUpdate(filter, update, { ...options, upsert })
      .select(profileFields)
      .lean();

  let profile;
  try {
    profile = await write(true);
  } catch (error) {
    // Concurrent first sign-ins can race on the unique Firebase UID index.
    if (error.code !== 11000 || error.keyPattern?.firebaseUid !== 1)
      throw error;
    profile = await write(false);
    if (!profile) throw error;
  }
  // Only one atomic write can observe the first transition to verified.
  const welcome = fields.emailVerified && !profile?.emailVerified;
  const current = await User.findOne(filter).select(profileFields).lean();
  if (welcome) current.mailStatus = await notify(req, 'welcome');
  return res.json(current);
}

export async function preferences(req, res) {
  const { language, theme } = req.body || {};
  if (
    !['vi', 'en', 'fr', 'de'].includes(language) ||
    !['light', 'dark'].includes(theme) ||
    Object.keys(req.body).length !== 2
  )
    return res.sendStatus(400);
  const result = await User.updateOne(
    { firebaseUid: req.firebaseUser.uid },
    { $set: { preferences: { language, theme } } },
    { runValidators: true },
  );
  return res
    .status(result.matchedCount ? 200 : 404)
    .json({ saved: !!result.matchedCount });
}
