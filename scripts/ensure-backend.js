const { spawn } = require("node:child_process");

const port = process.env.PORT || 5000;
const healthUrl = `http://localhost:${port}/api/v1/health`;

async function backendIsAvailable() {
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(1500) });
    if (!response.ok) return false;

    const health = await response.json();
    return health.data?.status === "ok";
  } catch {
    return false;
  }
}

async function startBackend() {
  if (await backendIsAvailable()) {
    console.log(`Backend is already healthy on port ${port}; reusing it.`);
    return;
  }

  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const backend = spawn(npm, ["run", "dev", "--prefix", "backend"], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env,
  });

  backend.on("error", (error) => {
    console.error("Could not start the backend:", error);
    process.exitCode = 1;
  });

  backend.on("exit", (code, signal) => {
    process.exitCode = code ?? (signal ? 1 : 0);
  });

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      if (backend.exitCode === null) backend.kill(signal);
    });
  }
}

startBackend().catch((error) => {
  console.error("Backend startup failed:", error);
  process.exitCode = 1;
});
