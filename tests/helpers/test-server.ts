import { spawn, type ChildProcess } from "child_process";
import path from "path";

const TEST_APP_DIR = path.resolve(__dirname, "../../test-app");
const PORT = 3099; // Use a non-standard port to avoid conflicts

let serverProcess: ChildProcess | null = null;

/**
 * Start the Next.js dev server and wait until it's ready.
 */
export async function startTestServer(): Promise<string> {
  const baseUrl = `http://localhost:${PORT}`;

  // Check if already running
  try {
    const res = await fetch(baseUrl);
    if (res.ok) return baseUrl;
  } catch {}

  return new Promise((resolve, reject) => {
    const npxPath = process.platform === "win32" ? "npx.cmd" : "npx";
    serverProcess = spawn(npxPath, ["next", "dev", "-p", String(PORT)], {
      cwd: TEST_APP_DIR,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env },
    });

    const timeout = setTimeout(() => {
      reject(new Error("Test server did not start within 30s"));
    }, 30_000);

    serverProcess.stdout?.on("data", (data: Buffer) => {
      const output = data.toString();
      // Next.js prints "Ready" or the URL when the server is up
      if (output.includes("Ready") || output.includes(`localhost:${PORT}`)) {
        clearTimeout(timeout);
        // Give it a moment to fully settle
        setTimeout(() => resolve(baseUrl), 1000);
      }
    });

    serverProcess.stderr?.on("data", (data: Buffer) => {
      const output = data.toString();
      // Next.js 15 prints ready message to stderr sometimes
      if (output.includes("Ready") || output.includes(`localhost:${PORT}`)) {
        clearTimeout(timeout);
        setTimeout(() => resolve(baseUrl), 1000);
      }
    });

    serverProcess.on("error", (err) => {
      clearTimeout(timeout);
      reject(err);
    });

    serverProcess.on("exit", (code) => {
      if (code !== 0 && code !== null) {
        clearTimeout(timeout);
        reject(new Error(`Test server exited with code ${code}`));
      }
    });
  });
}

/**
 * Stop the test server.
 */
export function stopTestServer() {
  if (serverProcess) {
    serverProcess.kill("SIGTERM");
    serverProcess = null;
  }
}

export const TEST_PORT = PORT;
