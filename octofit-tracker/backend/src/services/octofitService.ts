import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function requiredString(input: Record<string, unknown>, field: string) {
  const value = input[field];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw httpError(`${field} is required`, 400);
  }
  return value.trim();
}

function requiredObjectId(input: Record<string, unknown>, field: string) {
  const value = input[field];
  if (typeof value !== 'string' || !mongoose.Types.ObjectId.isValid(value)) {
    throw httpError(`${field} must be a valid ID`, 400);
  }
  return value;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  if (!isRecord(_input)) throw httpError('Request body must be an object', 400);

  const userId = requiredObjectId(_input, 'userId');
  const teamId = requiredObjectId(_input, 'teamId');
  const type = requiredString(_input, 'type');
  const minutes = _input.minutes;
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw httpError('minutes must be a positive number', 400);
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user) throw httpError('User not found', 404);
  if (!team) throw httpError('Team not found', 404);

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  if (!isRecord(_input)) throw httpError('Request body must be an object', 400);

  const name = requiredString(_input, 'name');
  const mascot = requiredString(_input, 'mascot');
  const rawMembers = _input.members ?? [];
  if (!Array.isArray(rawMembers)) throw httpError('members must be an array', 400);

  const memberIds: string[] = [];
  for (const member of rawMembers) {
    if (typeof member !== 'string' || !mongoose.Types.ObjectId.isValid(member)) {
      throw httpError('members must contain valid user IDs', 400);
    }
    memberIds.push(member);
  }

  if (memberIds.length > 0) {
    const members = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
    if (members.length !== new Set(memberIds).size) {
      throw httpError('One or more team members were not found', 404);
    }
  }

  const team = await Team.create({ name, mascot, members: memberIds });
  if (memberIds.length > 0) {
    await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  }
  return team.toObject();
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const totals = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
  ]);

  const totalsByTeam = new Map(
    totals.map((entry: { _id: mongoose.Types.ObjectId; totalPoints: number }) => [
      entry._id.toString(),
      entry.totalPoints,
    ]),
  );

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totalsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError('User not found', 404);

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .lean();
  const recentTypes = new Set(recentActivities.map((activity) => activity.type.toLowerCase()));
  const goal = user.fitnessGoal.trim().toLowerCase();

  const workouts = await Workout.find().lean();
  const ordered = workouts
    .map((workout) => {
      const focus = workout.focus.toLowerCase();
      const matchesGoal = focus === goal;
      const matchesActivity = recentTypes.has(focus) || recentTypes.has(workout.title.toLowerCase().split(' ')[0]);
      return { workout, matchesGoal, matchesActivity };
    })
    .sort((a, b) => {
      const aScore = Number(a.matchesGoal) + Number(a.matchesActivity);
      const bScore = Number(b.matchesGoal) + Number(b.matchesActivity);
      return bScore - aScore;
    });

  return ordered.map(({ workout, matchesGoal, matchesActivity }) => {
    let reason = `Matches your ${goal} fitness goal`;
    if (matchesActivity) {
      const activityType = [...recentTypes].find((type) => type === workout.focus.toLowerCase())
        ?? recentActivities[0]?.type;
      reason = `Recommended from your recent ${activityType ?? 'fitness'} activity`;
    } else if (!matchesGoal) {
      reason = `Suggested as a ${workout.focus} workout`;
    }
    return { ...workout, reason };
  });
}

export { User };
