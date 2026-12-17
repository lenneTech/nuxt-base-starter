/**
 * The template's Dockerfile builds across platforms: `deps` and `builder` run on the platform of
 * the machine that builds (`FROM --platform=$BUILDPLATFORM`), only the runner on the platform the
 * image is for. A multi-platform build then runs `pnpm install` and `nuxt build` once and natively,
 * instead of once per platform under emulation.
 *
 * Two things keep that safe, and this file pins both:
 * - every stage that installs or builds carries the flag, and the runner does not (a runner on the
 *   build platform would ship an image of the wrong architecture);
 * - the runner's guard fails the build when a native binary for another architecture reaches
 *   `.output`. It is run here against synthetic ELF headers, with `uname` stubbed.
 *
 * Lives in the repository root: `lt fullstack init` copies only `nuxt-base-template/`, and a project
 * may change its Dockerfile (a stage for sharp's binaries, an image of its own) without a test of
 * ours in the way.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, test } from 'node:test';

const dockerfile = readFileSync(new URL('../nuxt-base-template/Dockerfile', import.meta.url), 'utf8');

/** The stages in order: the `FROM` line and the lines up to the next `FROM`. */
export function dockerStages(text) {
  return text
    .split(/^(?=FROM )/m)
    .filter((part) => part.startsWith('FROM '))
    .map((part) => {
      const from = part.slice(0, part.indexOf('\n'));
      return { body: part, from, name: /\sAS\s+(\S+)/i.exec(from)?.[1] ?? '' };
    });
}

/** The command of the RUN instruction that contains `marker`, continuation lines included. */
export function runCommand(stageBody, marker) {
  const lines = stageBody.split('\n');
  for (let start = 0; start < lines.length; start++) {
    if (!lines[start].startsWith('RUN ')) continue;
    let end = start;
    while (end < lines.length - 1 && lines[end].endsWith('\\')) end++;
    const command = lines.slice(start, end + 1).join('\n');
    if (command.includes(marker)) return command.replace(/^RUN /, '');
  }
  return '';
}

const stages = dockerStages(dockerfile);
const runner = stages.at(-1);

describe('stages', () => {
  test('the template has the three stages deps, builder and runner', () => {
    assert.deepEqual(
      stages.map((stage) => stage.name),
      ['deps', 'builder', 'runner'],
    );
  });

  test('every stage that installs or builds runs on the build platform', () => {
    const working = stages.filter((stage) => /pnpm install|pnpm run build/.test(stage.body));
    assert.deepEqual(
      working.map((stage) => stage.name),
      ['deps', 'builder'],
    );
    for (const stage of working) {
      assert.match(stage.from, /^FROM --platform=\$BUILDPLATFORM node:/, `${stage.name}: ${stage.from}`);
    }
  });

  test('the runner runs on the target platform: no --platform in its FROM', () => {
    assert.doesNotMatch(runner.from, /--platform/);
  });

  test('all stages use the same image', () => {
    const images = new Set(stages.map((stage) => stage.from.replace(/^FROM (?:--\S+ )*/, '').split(/\s/)[0]));
    assert.equal(images.size, 1, [...images].join(', '));
  });
});

// The guard is POSIX shell, run by the image's busybox; macOS and Linux run it the same way.
describe('runner guard against native binaries of another architecture', { skip: process.platform === 'win32' }, () => {
  const guard = runCommand(runner.body, '7f454c46');
  const root = mkdtempSync(join(tmpdir(), 'nbs-cross-build-'));
  after(() => rmSync(root, { force: true, recursive: true }));

  const X86_64 = 62;
  const AARCH64 = 183;
  let caseNo = 0;

  /** An ELF header with the given e_machine, enough for the guard's two reads. */
  function elf(machine) {
    const header = Buffer.alloc(64);
    header.set([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1], 0);
    header.writeUInt16LE(machine, 18);
    return header;
  }

  /** Runs the guard in a fresh directory holding `files` under `.output`, with `uname -m` answering `arch`. */
  function runGuard(arch, files) {
    const dir = join(root, String(++caseNo));
    for (const [path, content] of Object.entries(files)) {
      const file = join(dir, '.output', path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
    }
    const bin = join(dir, 'bin');
    mkdirSync(bin);
    writeFileSync(join(bin, 'uname'), `#!/bin/sh\necho ${arch}\n`);
    chmodSync(join(bin, 'uname'), 0o755);
    try {
      execFileSync('sh', ['-c', guard], { cwd: dir, env: { ...process.env, PATH: `${bin}:${process.env.PATH}` }, stdio: 'pipe' });
      return { code: 0, stderr: '' };
    } catch (error) {
      return { code: error.status, stderr: String(error.stderr) };
    }
  }

  test('the runner carries the guard', () => {
    assert.notEqual(guard, '');
  });

  test('passes without native binaries', () => {
    assert.equal(runGuard('x86_64', { 'server/index.mjs': 'export {}' }).code, 0);
  });

  test('passes a binary built for the target', () => {
    const files = { 'server/node_modules/addon/addon.node': elf(X86_64) };
    assert.equal(runGuard('x86_64', files).code, 0);
  });

  test('fails on an addon built for another architecture and names it', () => {
    const result = runGuard('x86_64', { 'server/node_modules/addon/addon.node': elf(AARCH64) });
    assert.equal(result.code, 1);
    assert.match(result.stderr, /another architecture than x86_64: .*addon\.node/);
  });

  test('fails on a shared library for another architecture (sharp`s libvips)', () => {
    const files = { 'server/node_modules/@img/sharp-libvips-linuxmusl-x64/lib/libvips-cpp.so.8.17.3': elf(X86_64) };
    assert.equal(runGuard('aarch64', files).code, 1);
    assert.equal(runGuard('x86_64', files).code, 0);
  });

  test('passes a prebuilds directory that holds a binary for the target among others', () => {
    const files = {
      'server/node_modules/pkg/prebuilds/linux-arm64/pkg.musl.node': elf(AARCH64),
      'server/node_modules/pkg/prebuilds/linux-x64/pkg.musl.node': elf(X86_64),
      'server/node_modules/pkg/prebuilds/darwin-arm64/pkg.node': Buffer.from([0xcf, 0xfa, 0xed, 0xfe]),
    };
    assert.equal(runGuard('x86_64', files).code, 0);
    assert.equal(runGuard('aarch64', files).code, 0);
  });

  test('fails on a prebuilds directory without a binary for the target', () => {
    const files = { 'server/node_modules/pkg/prebuilds/linux-arm64/pkg.musl.node': elf(AARCH64) };
    const result = runGuard('x86_64', files);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /pkg\/prebuilds/);
  });

  test('passes a prebuilds directory without any Linux binary: no cross-build matter', () => {
    const files = {
      'server/node_modules/pkg/prebuilds/darwin-arm64/pkg.node': Buffer.from([0xcf, 0xfa, 0xed, 0xfe]),
      'server/node_modules/pkg/prebuilds/win32-x64/pkg.node': Buffer.from('MZ'),
    };
    assert.equal(runGuard('x86_64', files).code, 0);
  });

  test('skips files that are no ELF, and architectures it does not know', () => {
    assert.equal(runGuard('x86_64', { 'server/chunks/x.so.map': '{}' }).code, 0);
    assert.equal(runGuard('s390x', { 'server/node_modules/addon/addon.node': elf(AARCH64) }).code, 0);
  });
});
