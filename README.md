# Deploying an Express App with GitHub Actions and Render

This repository is a hands-on CI/CD lab. I built it to learn how GitHub Actions
validates application changes before Render deploys them.

The app itself is intentionally small: it is an Express 5 service written in
TypeScript. The deployment flow is the focus of this project.

## Deployment workflow

```text
Feature branch
    |
    v
Pull request to main
    |
    v
GitHub Actions: typecheck + test + build
    |
    v
Merge to main
    |
    v
GitHub Actions runs again
    |
    v
Render deploy
```

The repository uses Node.js 24 and a single verification command:

```bash
npm run verify
```

That command runs type checking, tests, and a TypeScript build in order.
The CI workflow does not deploy anything directly; it gives Render a passing
GitHub check that can be used as a deployment gate.

## 1. Run the app locally

Install Node.js 24 and the locked dependencies:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. The health endpoint is
`http://localhost:3000/api/health`.

Before pushing a change, run the same verification command used in CI:

```bash
npm run verify
```

## 2. Configure GitHub Actions

The workflow is stored at [`.github/workflows/ci.yml`](.github/workflows/ci.yml).
It runs on:

- pushes to `main`
- pull requests targeting `main`

The workflow installs dependencies with `npm ci`, then runs `npm run verify`.
The job is named `Verify`, which makes it easy to select as a required status check.

No Render API key or deploy hook is needed when Render is configured to wait for
GitHub Checks.

## 3. Create the Render web service

1. Sign in to Render and connect the GitHub account that owns this repository.
2. Choose **New > Web Service**.
3. Select this repository.
4. Use `main` as the production branch.
5. Add the following values:

| Render setting | Value |
| --- | --- |
| Runtime | Node |
| Build Command | `npm ci && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

Leave the root directory blank unless the service is moved into a subdirectory.
Render supplies the `PORT` environment variable, while the app defaults to port
`3000` for local use.

The initial deployment should finish with a public Render URL. Open the root path
and `/api/health` to confirm the service is reachable.

## 4. Deploy only after CI passes

After GitHub Actions is merged and running successfully:

1. Open the Render web service.
2. Go to the deploy or build settings.
3. Change automatic deployment to **After CI Checks Pass**.
4. Save the setting.

From this point, a push to `main` creates a GitHub Actions run. Render waits for
that run before starting the production deployment.

This is useful even when CI is not connected to a deploy command: Render is still
responsible for deployment, but it is explicitly gated by GitHub's check result.

## 5. Protect the main branch

For a stronger merge policy, create a GitHub ruleset for `main`:

1. Open **Settings > Rules > Rulesets**.
2. Create a ruleset named `Protect main`.
3. Target the default branch.
4. Require a pull request before merging.
5. Enable required status checks.
6. Select **Verify** as the required check.

When a pull request opens, GitHub Actions reports its result under the `Verify`
check. A failed or unfinished check cannot be merged under an active ruleset.

## 6. Release a normal change

Create a feature branch:

```bash
git switch -c feature/my-change
```

Make the change, commit it, and push the branch:

```bash
npm run verify
git add .
git commit -m "feat: describe the change"
git push -u origin feature/my-change
```

Open a pull request against `main`. Wait for the `Verify` workflow to finish,
review the diff, and merge only after the check passes.

After the merge, GitHub runs the workflow for `main`, then Render performs the
production deployment when that workflow succeeds.

## 7. Optional: Render pull request previews

Render can create a temporary web service for an open pull request:

1. Open the Render web service.
2. Enable **Pull Request Previews**.
3. Choose automatic previews or manual previews.

Automatic previews are created for eligible pull requests. Manual previews can
use a title marker such as `[render preview]`; the exact mode and options should
be reviewed in the Render dashboard because preview behavior and billing can
change.

The production service continues to serve `main` while a preview is open. Render
normally removes a preview after the pull request is merged or closed.

## 8. Troubleshooting deployments

### The workflow fails

Run this locally first:

```bash
npm ci
npm run verify
```

Then inspect the GitHub Actions `Verify` job for the first failing step.
A build failure, test failure, or type error should be fixed before merging.

### Render does not build

Confirm the Render settings match this repository:

```text
npm ci && npm run build
npm start
```

Also verify that Node.js 24 is available to the service and that the repository
is connected to the correct Render account.

### Render deploys even when CI fails

Check the Render auto-deploy setting. It must be set to wait
**After CI Checks Pass**, not **On Commit**. In GitHub, verify that `Verify` is
the exact name of the workflow job used by the ruleset or status check.



# Use `render.com` to host your website

### Setting

Source -> github repo
Branch -> main
Build Command -> npm ci && npm run build
Git credentials -> provide yours

Auto-Deploy -> After CI checks pass
Health check path -> /api/health

