# Migration Guide: Per-Pattern Movement Properties

This guide explains how to migrate your existing piece data to support per-pattern `canJump` and `infiniteRays` properties.

## What Changed

- **Before**: `firstMove` and `captureMove` were simple 2D arrays
- **After**: `firstMove` and `captureMove` are objects with `pattern`, `infiniteRays`, and `canJump` properties

## Migration Steps

### 1. Update Convex Schema

The schema has been updated to support the new structure. Deploy this change:

```bash
npx convex deploy
```

### 2. Run Migration

Execute the migration to convert existing data:

```bash
# Option A: Using the migration script
node scripts/migrate-pieces.js

# Option B: Using Convex dashboard
# Go to your Convex dashboard and run the migration function:
# mutations.migratePieceMovementPatterns()
```

### 3. Verify Migration

Check that the migration was successful:

```bash
# Check migration status
npx convex run migrations:checkMigrationStatus
```

## What the Migration Does

For each existing piece:

1. **If `firstMove` exists as a 2D array**: Converts it to `{ pattern: [...], infiniteRays: [false, ...], canJump: false }`
2. **If `captureMove` exists as a 2D array**: Converts it to `{ pattern: [...], infiniteRays: [false, ...], canJump: false }`
3. **Pieces already in new format**: Left unchanged

## After Migration

- All pieces will have the new structure
- You can now configure `canJump` and `infiniteRays` independently for each pattern
- The UI will show separate controls for first move and capture move patterns

## Rollback (if needed)

If you need to rollback, you can create a reverse migration that converts the new format back to the old format, but this is not recommended as you'll lose the per-pattern configuration.

## Testing

After migration, test your pieces to ensure:

1. Existing pieces still work correctly
2. New pieces can be created with per-pattern properties
3. Movement validation works for all pattern types
