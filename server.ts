import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express from "express";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "1mb" }));

const PORT = Number(process.env.PORT || 3000);
const SOLVER_PATH = path.resolve(__dirname, "server", "python_solver.py");

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/python-source", (_req, res) => {
  try {
    const code = fs.readFileSync(SOLVER_PATH, "utf-8");
    res.json({ code });
  } catch (err) {
    res.status(500).json({ error: "无法读取 Python 求解脚本源码" });
  }
});

app.post("/api/python-solve", (req, res) => {
  const input = req.body && typeof req.body === "object" ? req.body : {};
  const sanitizedPayload: Record<string, number> = {};
  const allowedKeys = [
    "receivableAmount",
    "receivableTermDays",
    "receivableRate",
    "factoringFeeRate",
    "confirmRatio",
    "arAdvanceRatio",
    "inventoryValue",
    "pledgeRatio",
    "inventoryVolatility",
    "inventoryRate",
    "orderAmount",
    "ownCapitalRatio",
    "orderRate",
    "creditScore",
    "coreCreditWeight",
    "stressShockPct",
    "dsoDays",
    "dioDays",
    "dpoDays",
    "seed",
  ];

  for (const key of allowedKeys) {
    const raw = input[key];
    if (typeof raw === "number" && Number.isFinite(raw)) {
      sanitizedPayload[key] = raw;
    }
  }

  // Windows 上命令为 python，类 Unix 上为 python3
  const pyCmd = process.platform === "win32" ? "python" : "python3";
  const py = spawn(pyCmd, [SOLVER_PATH, "--json"], {
    stdio: ["pipe", "pipe", "pipe"],
    // 禁止写入 .pyc 字节码缓存，避免沙箱/受限目录产生权限告警
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  });

  let stdout = "";
  let stderr = "";
  const timer = setTimeout(() => {
    py.kill("SIGKILL");
  }, 8000);

  py.stdout.on("data", (chunk: Buffer) => {
    stdout += chunk.toString("utf-8");
  });

  py.stderr.on("data", (chunk: Buffer) => {
    stderr += chunk.toString("utf-8");
  });

  py.on("error", (err) => {
    clearTimeout(timer);
    res.status(500).json({ error: `Python 求解进程启动失败: ${err.message}` });
  });

  py.on("close", (code) => {
    clearTimeout(timer);
    if (code !== 0) {
      res.status(500).json({
        error: `Python 数值求解器返回异常状态 (${code}): ${stderr || "未知错误"}`,
      });
      return;
    }
    try {
      const parsed = JSON.parse(stdout);
      res.json(parsed);
    } catch {
      res.status(500).json({ error: "Python 求解器返回数据格式解析失败" });
    }
  });

  py.stdin.write(JSON.stringify(sanitizedPayload));
  py.stdin.end();
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
