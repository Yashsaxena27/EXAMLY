import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { configureMongoDns } from '../config/db.js';
import Question from '../models/Question.js';
import { SEED_QUESTIONS } from './questionsData.js';

export async function seedQuestions() {
  const operations = SEED_QUESTIONS.map((question) => ({
    updateOne: {
      filter: { questionText: question.questionText },
      update: { $setOnInsert: question },
      upsert: true,
    },
  }));

  const result = await Question.bulkWrite(operations, { ordered: false });
  return {
    totalCatalog: SEED_QUESTIONS.length,
    inserted: result.upsertedCount || 0,
    existing: SEED_QUESTIONS.length - (result.upsertedCount || 0),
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
      `[seed:questions] Completed: ${summary.inserted} inserted, ${summary.existing} already existed (total catalog: ${summary.totalCatalog}).`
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
