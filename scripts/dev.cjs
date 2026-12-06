const { spawn } = require('node:child_process');

const children = ['backend', 'frontend'].map((packageDirectory) =>
  spawn(process.execPath, [process.env.npm_execpath, '--prefix', packageDirectory, 'run', 'dev'], {
    stdio: 'inherit',
  })
);

function stop(exitCode) {
  process.exitCode = exitCode;
  for (const child of children) child.kill();
}

process.once('SIGINT', () => stop(130));
process.once('SIGTERM', () => stop(143));
for (const child of children) {
  child.once('exit', (code) => {
    if (process.exitCode === undefined) stop(code ?? 1);
  });
  child.once('error', (error) => {
    console.error(error.message);
    stop(1);
  });
}
