import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { configureMongoDns } from '../config/db.js';
import { seedQuestions } from './seedQuestions.js';
import { SCHOOL_SEED_QUESTIONS } from './schoolQuestionsData.js';

export async function seedSchoolQuestions() {
  return seedQuestions(SCHOOL_SEED_QUESTIONS);
}

async function runCli() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error('[seed:school] MONGODB_URI is not configured in server/.env');
    process.exit(1);
  }

  try {
    configureMongoDns();
    await mongoose.connect(uri);
    const summary = await seedSchoolQuestions();
    console.log(
      `[seed:school] Completed: ${summary.inserted} inserted, ${summary.updated} updated, ${summary.unchanged} unchanged (catalog: ${summary.totalCatalog}).`
    );
  } catch (error) {
    console.error('[seed:school] Failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
