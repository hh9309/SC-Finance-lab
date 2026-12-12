import type { PythonSolverResult } from '../types/lab';

/**
 * Python 运行环境适配层
 * ----------------------
 * 1) 项目内 Node 服务端可用时（本地开发 / 自托管），优先调用 /api/python-solve；
 * 2) 部署为纯静态站点（如 GitHub Pages / Netlify / Vercel 静态托管）时，
 *    /api/python-solve 会返回 SPA 的 HTML 页面（触发 "Unexpected token '<'"），
 *    此时自动回退到浏览器内置的 Python 运行时（Pyodide / WebAssembly），
 *    直接在浏览器里执行同一份求解脚本并输出结果，无需后端与本地 Python。
 */

export type PyRuntimeKind = 'server' | 'browser';

/** 表示「当前部署环境没有可用的后端 Python 服务」，可安全回退到浏览器运行时 */
export class BackendUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackendUnavailableError';
  }
}

interface PyodideLike {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (key: string, value: unknown) => void;
    get: (key: string) => unknown;
  };
}

const PYODIDE_CDN = 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/';

let pyodidePromise: Promise<PyodideLike> | null = null;

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[data-pyodide="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.pyodide = src;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('浏览器 Python 运行时（Pyodide）加载失败，请检查网络后重试'));
    document.head.appendChild(script);
  });
}

async function getPyodide(): Promise<PyodideLike> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      await loadScriptOnce(`${PYODIDE_CDN}pyodide.js`);
      const loader = (window as unknown as {
        loadPyodide?: (opts: { indexURL: string }) => Promise<PyodideLike>;
      }).loadPyodide;
      if (typeof loader !== 'function') {
        throw new Error('浏览器 Python 运行时（Pyodide）初始化失败');
      }
      return loader({ indexURL: PYODIDE_CDN });
    })().catch((err) => {
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

/** 在项目内 Node 服务端的真实 Python 解释器中执行求解脚本 */
export async function runSolverOnServer(
  payload: Record<string, number>
): Promise<PythonSolverResult> {
  let response: Response;
  try {
    response = await fetch('/api/python-solve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new BackendUnavailableError('无法连接项目内 Python 服务');
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    // 静态站点常见情况：接口返回 index.html（SPA 回退），无法解析为 JSON
    throw new BackendUnavailableError('当前部署环境未提供 Python 后端服务');
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || '代码执行失败');
  }
  return data as PythonSolverResult;
}

/**
 * 在浏览器内置 Python 运行时（Pyodide）中执行求解脚本。
 * 与项目内脚本完全一致，仅依赖标准库，因此可直接在 WebAssembly 中运行。
 */
export async function runSolverInBrowser(
  payload: Record<string, number>,
  source: string
): Promise<PythonSolverResult> {
  const pyodide = await getPyodide();

  const runner = `
import json as _json

def _scf_execute(_src, _params_json):
    _ns = {"__name__": "scf_solver"}
    exec(compile(_src, "scf_solver.py", "exec"), _ns)
    return _json.dumps(
        _ns["solve_supply_chain_finance"](_json.loads(_params_json)),
        ensure_ascii=False,
    )

_scf_result_json = _scf_execute(SCF_SOURCE, SCF_PARAMS_JSON)
`;

  pyodide.globals.set('SCF_SOURCE', source);
  pyodide.globals.set('SCF_PARAMS_JSON', JSON.stringify(payload));

  await pyodide.runPythonAsync(runner);

  const raw = pyodide.globals.get('_scf_result_json');
  if (typeof raw !== 'string') {
    throw new Error('浏览器 Python 运行时返回数据异常');
  }
  return JSON.parse(raw) as PythonSolverResult;
}

/** 统一入口：优先服务端，静态部署时自动回退浏览器运行时 */
export async function runSolver(
  payload: Record<string, number>,
  source: string
): Promise<{ result: PythonSolverResult; runtime: PyRuntimeKind }> {
  try {
    const result = await runSolverOnServer(payload);
    return { result, runtime: 'server' };
  } catch (err) {
    if (!(err instanceof BackendUnavailableError)) throw err;
  }
  const result = await runSolverInBrowser(payload, source);
  return { result, runtime: 'browser' };
}
