# Branch Protection Configuration

## Main Branch Protection Rules

The following branch protection rules should be configured in GitHub:

### Required Status Checks

- ✅ CI workflow must pass
- ✅ Security scan must pass
- ✅ Type checking must pass
- ✅ Linting must pass

### Required Reviews

- ✅ Require pull request reviews before merging
- ✅ Dismiss stale reviews when new commits are pushed
- ✅ Require review from code owners

### Additional Rules

- ✅ Require branches to be up to date before merging
- ✅ Require linear history
- ✅ Restrict pushes that create files larger than 100MB
- ✅ Require signed commits (optional)

### Protected Branches

- `main` - Production branch
- `develop` - Development branch (optional)

## Setup Instructions

1. Go to repository Settings > Branches
2. Add rule for `main` branch
3. Configure the above settings
4. Save the rule

## Code Owners

Create `.github/CODEOWNERS` file to define who can approve changes to specific files.
