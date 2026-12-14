/**
 * Releases the game to the demo site. See "Releasing" in README.md.
 *
 *   npm run release                  a patch release: 0.1.0 to 0.1.1
 *   npm run release -- minor         0.1.0 to 0.2.0 (or major)
 *   npm run release -- --no-push     everything but the two pushes, to look it over first
 *
 * It checks both repositories are clean and up to date on their default branches, runs the lint
 * and tests, bumps the version in package.json, builds, copies dist/ into the
 * demos repository's folder named in deploy.json, commits both, tags this one
 * v<version> and pushes both. GitHub Pages serves the demos repository, so the push
 * is the deploy. Folders the game has moved from (movedFrom in deploy.json) get a
 * page and service worker that send players on; see scripts/moved.mjs.
 *
 * The demos repository is ../demos next to this one, or set DEMOS_DIR.
 */
import {execFileSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import deploy from '../deploy.json' with {type: 'json'};
import {checkDeploy, movedPage, movedServiceWorker} from './moved.mjs';

const GAME = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEMOS = resolve(process.env.DEMOS_DIR ?? join(GAME, '..', 'demos'));
const DEMO_FOLDER = join(DEMOS, deploy.folder);
const SITE_URL = `https://jessheart.github.io/demos/${deploy.folder}/`;
/** Every folder of the demos repository that the release writes. */
const FOLDERS = [deploy.folder, ...deploy.movedFrom];
/** Each repository's default branch, where releases are made from and pushed to. */
const GAME_BRANCH = 'main';
const DEMOS_BRANCH = 'master';
const BUMPS = ['patch', 'minor', 'major'];

const args = process.argv.slice(2);
const bump = args.find((arg) => !arg.startsWith('--')) ?? 'patch';
const push = !args.includes('--no-push');

/** npm is a .cmd file on Windows, which only runs through a shell. Its arguments here have no spaces, so that's safe. */
const options = (command) => ({shell: process.platform === 'win32' && command === 'npm'});

/** Runs a command, showing its output, and throws if it fails. */
function run(cwd, command, ...commandArgs) {
  try {
    execFileSync(command, commandArgs, {cwd, stdio: 'inherit', ...options(command)});
  } catch {
    throw new Error(`"${[command, ...commandArgs].join(' ')}" failed.`);
  }
}

/** Runs a command and returns its output. */
function read(cwd, command, ...commandArgs) {
  return execFileSync(command, commandArgs, {cwd, encoding: 'utf8', ...options(command)}).trim();
}

function step(message) {
  console.log(`\n== ${message}`);
}

function stop(message) {
  console.error(`\nRelease stopped: ${message}`);
  process.exit(1);
}

// a command that fails outside the build steps stops the release with its message, not a stack trace
process.on('uncaughtException', (error) => stop(error.message));

/** Stops unless the repository is on its branch with nothing uncommitted or unpushed, and pulls the latest. */
function checkRepository(dir, name, branch) {
  if (!existsSync(join(dir, '.git'))) { stop(`no ${name} repository at ${dir}. Clone it there or set DEMOS_DIR.`); }
  if (read(dir, 'git', 'branch', '--show-current') !== branch) { stop(`${name} isn't on ${branch}.`); }
  if (read(dir, 'git', 'status', '--porcelain')) { stop(`${name} has uncommitted changes.`); }
  run(dir, 'git', 'pull', '--ff-only');
  if (read(dir, 'git', 'rev-list', '--count', `origin/${branch}..HEAD`) !== '0') { stop(`${name} has unpushed commits.`); }
}

/** Puts back everything the release changed before it committed. */
function undo() {
  run(GAME, 'git', 'checkout', '--', 'package.json', 'package-lock.json');
  // a folder the last release didn't have, as after a move, has nothing to check out
  run(DEMOS, 'git', 'checkout', 'HEAD', '--', ...FOLDERS.filter(
    (folder) => read(DEMOS, 'git', 'ls-tree', '--name-only', 'HEAD', folder) !== ''));
  run(DEMOS, 'git', 'clean', '-fdq', '--', ...FOLDERS);
}

try { checkDeploy(deploy); } catch (error) { stop(error.message); }
if (!BUMPS.includes(bump)) { stop(`"${bump}" isn't one of ${BUMPS.join(', ')}.`); }

step('Checking both repositories');
checkRepository(GAME, 'the game', GAME_BRANCH);
checkRepository(DEMOS, 'demos', DEMOS_BRANCH);

step('Lint and tests');
run(GAME, 'npm', 'run', 'lint');
run(GAME, 'npm', 'run', 'test:run');

let tag;
try {
  step(`Bumping the ${bump} version`);
  run(GAME, 'npm', 'version', bump, '--no-git-tag-version');
  tag = `v${JSON.parse(readFileSync(join(GAME, 'package.json'), 'utf8')).version}`;
  if (read(GAME, 'git', 'tag', '--list', tag)) { throw new Error(`the tag ${tag} already exists.`); }

  step(`Building ${tag}`);
  run(GAME, 'npm', 'run', 'build');

  step(`Copying the build to ${DEMO_FOLDER}`);
  // replace the whole folder, so the last release's hashed files don't pile up
  rmSync(DEMO_FOLDER, {recursive: true, force: true});
  cpSync(join(GAME, 'dist'), DEMO_FOLDER, {recursive: true});

  for (const old of deploy.movedFrom) {
    step(`Sending ${old}/ on to ${deploy.folder}/`);
    const oldFolder = join(DEMOS, old);
    rmSync(oldFolder, {recursive: true, force: true});
    mkdirSync(oldFolder);
    writeFileSync(join(oldFolder, 'index.html'), movedPage(deploy.folder));
    writeFileSync(join(oldFolder, 'sw.js'), movedServiceWorker(deploy.folder));
  }
} catch (error) {
  undo();
  stop(`${error.message} Nothing was committed, and the changes have been put back.`);
}

step(`Committing and tagging ${tag}`);
run(GAME, 'git', 'commit', '-m', `Release ${tag}`, '--', 'package.json', 'package-lock.json');
run(GAME, 'git', 'tag', '-a', tag, '-m', `Release ${tag}`);
run(DEMOS, 'git', 'add', '--all', '--', ...FOLDERS);
run(DEMOS, 'git', 'commit', '-m', `Visual Novel ${tag}`);

if (!push) {
  console.log(`\n${tag} is committed and tagged, but not pushed. To publish it:`);
  console.log(`  git -C "${GAME}" push --atomic origin ${GAME_BRANCH} ${tag}`);
  console.log(`  git -C "${DEMOS}" push origin ${DEMOS_BRANCH}`);
  console.log('To drop it instead:');
  console.log(`  git -C "${GAME}" tag -d ${tag} && git -C "${GAME}" reset --hard HEAD~1`);
  console.log(`  git -C "${DEMOS}" reset --hard HEAD~1`);
  process.exit(0);
}

step('Pushing');
run(GAME, 'git', 'push', '--atomic', 'origin', GAME_BRANCH, tag);
run(DEMOS, 'git', 'push', 'origin', DEMOS_BRANCH);

console.log(`\nReleased ${tag}. GitHub Pages updates ${SITE_URL} in a minute or two.`);
