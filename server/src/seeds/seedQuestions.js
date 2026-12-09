import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { configureMongoDns } from '../config/db.js';
import Question from '../models/Question.js';
import { createQuestionSchema } from '../validators/adminValidators.js';
import { SEED_QUESTIONS } from './questionsData.js';

export function validateSeedCatalog(catalog = SEED_QUESTIONS) {
  if (!Array.isArray(catalog) || catalog.length === 0) {
    throw new Error('Seed catalog must be a non-empty array of questions');
  }

  const seenSeedKeys = new Set();
  const seenTexts = new Set();
  const validated = [];

  for (let index = 0; index < catalog.length; index += 1) {
    const raw = catalog[index];
    const seedKey = typeof raw?.seedKey === 'string' ? raw.seedKey.trim() : '';
    if (!seedKey) {
      throw new Error(`Malformed seed question at index ${index}: seedKey is required`);
    }
    if (seenSeedKeys.has(seedKey)) {
      throw new Error(`Duplicate seedKey "${seedKey}" in seed catalog`);
    }
    seenSeedKeys.add(seedKey);

    const parsed = createQuestionSchema.safeParse(raw);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      throw new Error(
        `Malformed seed question "${seedKey}": ${firstIssue?.message || 'validation failed'}`
      );
    }

    const normalizedOptions = parsed.data.options.map((opt) => opt.trim().toLowerCase());
    if (new Set(normalizedOptions).size !== 4) {
      throw new Error(
        `Malformed seed question "${seedKey}": all 4 options must be distinct`
      );
    }

    const textKey = parsed.data.questionText.trim().toLowerCase();
    if (seenTexts.has(textKey)) {
      throw new Error(
        `Duplicate questionText for "${seedKey}" in seed catalog`
      );
    }
    seenTexts.add(textKey);

    validated.push({
      ...parsed.data,
      seedKey,
    });
  }

  return validated;
}

export async function seedQuestions(catalog = SEED_QUESTIONS) {
  const validatedQuestions = validateSeedCatalog(catalog);
  const seedKeys = validatedQuestions.map((q) => q.seedKey);
  const questionTexts = validatedQuestions.map((q) => q.questionText);

  const existingDocs = await Question.find({
    $or: [
      { seedKey: { $in: seedKeys } },
      { questionText: { $in: questionTexts } },
    ],
  }).select('_id seedKey questionText');

  const bySeedKey = new Map();
  const byText = new Map();
  for (const doc of existingDocs) {
    if (doc.seedKey) {
      bySeedKey.set(doc.seedKey, doc);
    }
    if (doc.questionText) {
      byText.set(doc.questionText.trim().toLowerCase(), doc);
    }
  }

  const toInsert = [];
  const toUpdateSeedKey = [];
  let unchanged = 0;

  for (const question of validatedQuestions) {
    const matchedByKey = bySeedKey.get(question.seedKey);
    if (matchedByKey) {
      unchanged += 1;
      continue;
    }

    const matchedByText = byText.get(question.questionText.trim().toLowerCase());
    if (matchedByText) {
      if (!matchedByText.seedKey) {
        toUpdateSeedKey.push({
          updateOne: {
            filter: { _id: matchedByText._id, seedKey: { $exists: false } },
            update: { $set: { seedKey: question.seedKey } },
          },
        });
      } else {
        unchanged += 1;
      }
      continue;
    }

    toInsert.push(question);
  }

  let inserted = 0;
  let updated = 0;

  if (toInsert.length > 0) {
    const createdDocs = await Question.insertMany(toInsert, { ordered: true });
    inserted = createdDocs.length;
  }

  if (toUpdateSeedKey.length > 0) {
    const updateRes = await Question.bulkWrite(toUpdateSeedKey, { ordered: false });
    updated = updateRes.modifiedCount || 0;
    unchanged += toUpdateSeedKey.length - updated;
  }

  return {
    totalCatalog: validatedQuestions.length,
    inserted,
    updated,
    unchanged,
    existing: updated + unchanged,
  };
}

async function runCli() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error('[seed:questions] MONGODB_URI is not configured in server/.env');
    process.exit(1);
  }

  try {
    configureMongoDns();
    await mongoose.connect(uri);
    const summary = await seedQuestions();
    console.log(
      `[seed:questions] Completed: ${summary.inserted} inserted, ${summary.updated} updated, ${summary.unchanged} unchanged (catalog: ${summary.totalCatalog}).`
    );
  } catch (error) {
    console.error('[seed:questions] Failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
