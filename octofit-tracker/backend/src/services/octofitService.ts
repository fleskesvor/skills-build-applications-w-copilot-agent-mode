import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid activity');
  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (!isObjectId(userId) || !isObjectId(teamId)) throw httpError(400, 'Valid userId and teamId are required');
  if (typeof type !== 'string' || !type.trim()) throw httpError(400, 'Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) throw httpError(400, 'Minutes must be a positive number');

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw httpError(404, 'User or team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid team');
  const { name, mascot, members } = input as Record<string, unknown>;
  if (typeof name !== 'string' || !name.trim()) throw httpError(400, 'Team name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) throw httpError(400, 'Team mascot is required');

  let memberIds: string[] = [];
  if (members !== undefined) {
    if (!Array.isArray(members) || members.some((member) => !isObjectId(member))) {
      throw httpError(400, 'Team members must be valid user IDs');
    }
    memberIds = [...new Set(members as string[])];
  }

  const existingMembers = memberIds.length ? await User.find({ _id: { $in: memberIds } }).select('_id') : [];
  if (existingMembers.length !== memberIds.length) throw httpError(404, 'One or more team members were not found');

  const team = await Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
  await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map((entry) => entry._id) } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));
  return totals
    .map((entry) => ({
      teamName: teamNames.get(entry._id.toString()) ?? 'Unknown team',
      totalPoints: entry.totalPoints,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError(404, 'User not found');

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .lean();
  const goal = String(user.fitnessGoal ?? '').toLowerCase();
  const recentTypes = recentActivities.map((activity) => String(activity.type).toLowerCase());
  const typeFocus = recentTypes.find((type) => ['run', 'walk', 'cycle'].includes(type));
  const preferredFocus = goal === 'strength'
    ? 'strength'
    : goal || (typeFocus ? 'endurance' : '');

  let workout = await Workout.findOne({
    focus: preferredFocus,
  }).lean();
  if (!workout) workout = await Workout.findOne().lean();
  if (!workout) return [];

  const reason = preferredFocus === 'strength'
    ? 'Matches your strength activity and fitness goal'
    : recentTypes.length
      ? `Recommended for your recent ${recentTypes[0]} activity and endurance goal`
      : `Matches your ${preferredFocus || 'current'} fitness goal`;
  return [{ ...workout, reason }];
}

export { User };
