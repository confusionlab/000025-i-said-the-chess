# Feature Flags

This project supports both environment-based and database-driven feature flags.

## Environment Variables

Set these in your `.env.local` file:

```bash
# Convex Configuration
CONVEX_DEPLOYMENT=your_deployment_id
NEXT_PUBLIC_CONVEX_URL=your_convex_url

# Feature Flags
# Development features
NEXT_PUBLIC_FEATURE_DEBUG_MODE=false
NEXT_PUBLIC_FEATURE_DEV_TOOLS=false

# Game features
NEXT_PUBLIC_FEATURE_CUSTOM_PIECES=true
NEXT_PUBLIC_FEATURE_CUSTOM_BOARDS=true
NEXT_PUBLIC_FEATURE_EFFECTS=true
NEXT_PUBLIC_FEATURE_PROMOTION=true

# UI features
NEXT_PUBLIC_FEATURE_ANIMATIONS=true
NEXT_PUBLIC_FEATURE_SOUND=false
NEXT_PUBLIC_FEATURE_HAPTIC_FEEDBACK=false

# Experimental features
NEXT_PUBLIC_FEATURE_OFFLINE_MODE=false
NEXT_PUBLIC_FEATURE_MULTIPLAYER=false
NEXT_PUBLIC_FEATURE_AI=false

# Performance features
NEXT_PUBLIC_FEATURE_CACHING=true
NEXT_PUBLIC_FEATURE_LAZY_LOADING=true
```

## Usage

### In React Components

```tsx
import { useFeatureFlag } from '@/hooks/useFeatureFlag';

function MyComponent() {
  const enableCustomPieces = useFeatureFlag('custom_pieces');

  if (enableCustomPieces) {
    return <CustomPiecesBuilder />;
  }

  return <StandardPieces />;
}
```

### In Server Code

```tsx
import { isFeatureEnabled } from '@/lib/featureFlags';

if (isFeatureEnabled('enableCustomBoards')) {
  // Custom board logic
}
```

### Database Flags

Use the Convex API to manage database-driven flags:

```tsx
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';

function AdminPanel() {
  const flags = useQuery(api.featureFlags.list, {});
  const toggleFlag = useMutation(api.featureFlags.toggle);

  return (
    <div>
      {flags?.map(flag => (
        <label key={flag.key}>
          <input
            type="checkbox"
            checked={flag.enabled}
            onChange={() => toggleFlag({ key: flag.key })}
          />
          {flag.key}
        </label>
      ))}
    </div>
  );
}
```

## Adding New Flags

1. Add to environment variables in `.env.local`
2. Add to `src/lib/featureFlags.ts` if needed
3. Use `useFeatureFlag` hook in components
4. Add to database via Convex admin if needed

## Flag Priority

1. Environment variables (highest priority)
2. Database flags (fallback)
3. Default values (lowest priority)
