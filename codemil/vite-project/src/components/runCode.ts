import Interpreter from 'js-interpreter';
import { usePyodide } from '../hooks/usePyodide';

/* ---- JS ---- */
export const runJS = async (code: string, stdin: string) => {
    const tokens = stdin.trim().split(/\s+/);
    function init(itp: Interpreter, global: any) {
        const queue = [...tokens];
        const inputFn = itp.createNativeFunction(() => {
        const v = queue.shift() ?? '';
        const n = Number(v);
        return isNaN(n) ? v : n;
        });
        itp.setProperty(global, 'input', inputFn);
        itp.setProperty(global, 'prompt', inputFn);
    }
    new Interpreter(code, init).run();
};

/* ---- Python ---- */
export const runPy = async (code: string, stdin: string) => {
    const { pyodide } = await usePyodide();
    await pyodide.runPythonAsync(`
    import builtins, sys, io
    builtins.input = lambda prompt='': sys.stdin.readline().rstrip('\\n')
    sys.stdin = io.StringIO("""${stdin.replace(/\r\n/g, '\n')}""")
    `);
    await pyodide.runPythonAsync(code);
};

/* ---- Facade ---- */
export const runCode = async (
    lang: 'javascript' | 'python',
    code: string,
    stdin: string | null,
    ) => {
    if (lang === 'javascript') return runJS(code, stdin ?? '');
    return runPy(code, stdin ?? '');
};