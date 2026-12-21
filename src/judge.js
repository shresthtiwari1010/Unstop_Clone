const vm = require('node:vm');

function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (typeof a === 'object') {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    for (const k of keysA) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
      if (!deepEqual(a[k], b[k])) return false;
    }
    return true;
  }
  return false;
}

/**
 * Execute user JavaScript solution inside an isolated node:vm context against test cases.
 * @param {string} code
 * @param {string} functionName
 * @param {Array<{input: any[], expected: any, hidden?: boolean, unordered?: boolean}>} testCases
 * @param {{ visibleOnly?: boolean, timeoutMs?: number }} options
 */
function executeJavaScriptSolution(code, functionName, testCases, options = {}) {
  const { visibleOnly = false, timeoutMs = 600 } = options;
  const cases = visibleOnly ? testCases.filter((tc) => !tc.hidden) : testCases;

  if (!code || typeof code !== 'string' || code.length > 32000) {
    return {
      status: 'Compile Error',
      passedCount: 0,
      totalCount: cases.length,
      runtimeMs: 0,
      logs: [],
      results: [],
      error: 'Submission must be non-empty and under 32KB.'
    };
  }

  const logs = [];
  const sandbox = {
    console: {
      log: (...args) => {
        if (logs.length < 40) {
          logs.push(args.map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(' '));
        }
      }
    },
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Map,
    Set,
    parseInt,
    parseFloat,
    isNaN,
    isFinite
  };

  const context = vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false }
  });

  const tStart = performance.now();
  try {
    const compiled = new vm.Script(`${code}\n;globalThis.__userFn = typeof ${functionName} === 'function' ? ${functionName} : null;`, {
      filename: 'submission.js'
    });
    compiled.runInContext(context, { timeout: timeoutMs });
  } catch (err) {
    const elapsed = Number((performance.now() - tStart).toFixed(2));
    const isTimeout = err && /timed out/i.test(String(err.message));
    return {
      status: isTimeout ? 'Time Limit Exceeded' : 'Compile Error',
      passedCount: 0,
      totalCount: cases.length,
      runtimeMs: elapsed,
      logs,
      results: [],
      error: err ? err.message : 'Syntax error'
    };
  }

  if (typeof sandbox.__userFn !== 'function') {
    return {
      status: 'Compile Error',
      passedCount: 0,
      totalCount: cases.length,
      runtimeMs: Number((performance.now() - tStart).toFixed(2)),
      logs,
      results: [],
      error: `Expected function "${functionName}" to be defined.`
    };
  }

  const results = [];
  let passedCount = 0;
  let overallStatus = 'Accepted';

  for (let i = 0; i < cases.length; i++) {
    const tc = cases[i];
    const argsClone = JSON.parse(JSON.stringify(tc.input));
    const caseStart = performance.now();
    try {
      context.__caseArgs = argsClone;
      const callScript = new vm.Script(`__userFn(...__caseArgs)`);
      const actual = callScript.runInContext(context, { timeout: timeoutMs });
      const caseMs = Number((performance.now() - caseStart).toFixed(2));

      let passed = false;
      if (tc.unordered && Array.isArray(actual) && Array.isArray(tc.expected)) {
        const sortNorm = (arr) => [...arr].map((x) => JSON.stringify(x)).sort();
        passed = deepEqual(sortNorm(actual), sortNorm(tc.expected));
      } else {
        passed = deepEqual(actual, tc.expected);
      }

      if (passed) {
        passedCount++;
      } else if (overallStatus === 'Accepted') {
        overallStatus = 'Wrong Answer';
      }

      results.push({
        caseIndex: i + 1,
        hidden: Boolean(tc.hidden),
        passed,
        runtimeMs: caseMs,
        input: tc.hidden ? '[Hidden Test Case]' : tc.input,
        expected: tc.hidden ? '[Hidden]' : tc.expected,
        actual: tc.hidden ? (passed ? '[Passed]' : '[Mismatch]') : actual
      });
    } catch (err) {
      const caseMs = Number((performance.now() - caseStart).toFixed(2));
      const isTimeout = err && /timed out/i.test(String(err.message));
      overallStatus = isTimeout ? 'Time Limit Exceeded' : 'Runtime Error';
      results.push({
        caseIndex: i + 1,
        hidden: Boolean(tc.hidden),
        passed: false,
        runtimeMs: caseMs,
        input: tc.hidden ? '[Hidden Test Case]' : tc.input,
        expected: tc.hidden ? '[Hidden]' : tc.expected,
        actual: null,
        error: err ? err.message : 'Runtime failure'
      });
      break;
    }
  }

  const totalRuntimeMs = Number((performance.now() - tStart).toFixed(2));
  return {
    status: overallStatus,
    passedCount,
    totalCount: cases.length,
    runtimeMs: totalRuntimeMs,
    logs,
    results
  };
}

module.exports = { executeJavaScriptSolution };
