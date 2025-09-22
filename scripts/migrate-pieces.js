#!/usr/bin/env node

/**
 * Migration script to convert old piece movement patterns to new format
 * Run this after updating the Convex schema
 */

const { ConvexHttpClient } = require('convex/browser');

const CONVEX_URL =
  process.env.CONVEX_URL || 'https://your-deployment-url.convex.cloud';

async function runMigration() {
  const client = new ConvexHttpClient(CONVEX_URL);

  try {
    console.log('🔍 Checking migration status...');
    const status = await client.query('migrations:checkMigrationStatus');
    console.log(
      `📊 Status: ${status.needsMigration} pieces need migration, ${status.alreadyMigrated} already migrated`
    );

    if (status.needsMigration === 0) {
      console.log('✅ No migration needed!');
      return;
    }

    console.log('🚀 Starting migration...');
    const result = await client.mutation(
      'migrations:migratePieceMovementPatterns'
    );
    console.log(
      `✅ Migration complete! Migrated ${result.migratedCount} out of ${result.totalPieces} pieces`
    );
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
