// Electron shell: starts the frozen Python sidecar on a free loopback port,
// waits for /api/health, then opens a window pointing at it.
const { app, BrowserWindow, session, dialog } = require("electron");
const { spawn } = require("child_process");
const net = require("net");
const http = require("http");
const path = require("path");

let server = null;
let quitting = false;

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

function sidecarPath() {
  const exe = process.platform === "win32" ? "micprofiler-server.exe" : "micprofiler-server";
  const base = app.isPackaged
    ? path.join(process.resourcesPath, "server")
    : path.join(__dirname, "..", "..", "dist-sidecar", "micprofiler-server");
  return path.join(base, exe);
}

function waitHealthy(port, tries = 100) {
  return new Promise((resolve, reject) => {
    const attempt = (left) => {
      const retry = () =>
        left <= 0 ? reject(new Error("Server did not start")) : setTimeout(() => attempt(left - 1), 300);
      http
        .get({ host: "127.0.0.1", port, path: "/api/health" }, (res) => {
          res.resume();
          res.statusCode === 200 ? resolve() : retry();
        })
        .on("error", retry);
    };
    attempt(tries);
  });
}

async function start() {
  const port = await freePort();
  const origin = `http://127.0.0.1:${port}`;

  server = spawn(sidecarPath(), ["--host", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, MICPROFILER_DATA_DIR: path.join(app.getPath("userData"), "data") },
    stdio: "inherit",
  });
  server.on("exit", (code) => {
    if (!quitting) {
      dialog.showErrorBox("Mic Profiler", `Background server stopped (code ${code}).`);
      app.quit();
    }
  });

  await waitHealthy(port);

  // Allow microphone access only for our own local origin
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) =>
    cb(permission === "media" && wc.getURL().startsWith(origin))
  );

  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadURL(origin);
}

app.whenReady().then(start).catch((e) => {
  dialog.showErrorBox("Mic Profiler", String(e));
  app.quit();
});
app.on("before-quit", () => {
  quitting = true;
  if (server) server.kill();
});
app.on("window-all-closed", () => app.quit());
