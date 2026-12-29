/**
 * Small, safe expression evaluator used by the simulator.
 *
 * Supported:
 *  - numbers, strings, true / false
 *  - + - * / %  and unary - !
 *  - == != < <= > >=
 *  - && ||
 *  - parentheses, math functions, and list helpers length/get/set
 *  - names:
 *      token.amount, token.label, amount
 *      iteration
 *      <nodeId>.<field>      e.g. store-campaign-fund.balance
 *      state.<nodeId>.<field>
 *
 * Note: node ids can contain hyphens. Write subtraction with spaces (a - b).
 */

export type ExprValue = number | string | boolean;
export type EvaluationValue = ExprValue | unknown[];
/** A variable value: an expression value, or a parsed JSON object / array. */
export type StoredValue = ExprValue | Record<string, unknown> | unknown[];

export interface ExprContext {
  state: Record<string, Record<string, any>>;
  vars?: Record<string, unknown>;
  token?: { amount?: number; label?: string };
  iteration?: number;
  extra?: Record<string, unknown>;
}

/** Converts a stored value to an expression value. JSON objects must be read by field. */
function toExprValue(value: unknown, label: string): ExprValue {
  if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (value === undefined || value === null) return 0;
  throw new ExpressionError(`"${label}" is a JSON object. Read one field, for example ${label}.key`);
}

function toEvaluationValue(value: unknown, label: string): EvaluationValue {
  return Array.isArray(value) ? value : toExprValue(value, label);
}

const RESERVED_VAR_NAMES = new Set([
  'true',
  'false',
  'iteration',
  'amount',
  'token',
  'state',
  'vars',
  'min',
  'max',
  'abs',
  'round',
  'floor',
  'ceil',
  'pow',
  'length',
  'get',
  'set',
]);

export function isValidVariableName(name: string): boolean {
  const trimmed = name.trim();
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmed) && !RESERVED_VAR_NAMES.has(trimmed);
}

export function coerceVariableValue(type: 'object', raw: unknown): StoredValue;
export function coerceVariableValue(type: 'list', raw: unknown): unknown[];
export function coerceVariableValue(type: 'number' | 'string' | 'boolean', raw: unknown): ExprValue;
export function coerceVariableValue(type: 'number' | 'string' | 'boolean' | 'object' | 'list', raw: unknown): StoredValue;
export function coerceVariableValue(
  type: 'number' | 'string' | 'boolean' | 'object' | 'list',
  raw: unknown
): StoredValue {
  if (type === 'list') {
    if (typeof raw === 'string') {
      try {
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return Array.isArray(raw) ? [...raw] : [];
  }
  if (type === 'object') {
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed) return {};
      try {
        const parsed = JSON.parse(trimmed);
        return parsed === null ? {} : parsed;
      } catch {
        return {};
      }
    }
    if (raw !== null && typeof raw === 'object') return raw as Record<string, unknown> | unknown[];
    return {};
  }
  if (type === 'number') {
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    if (typeof raw === 'boolean') return raw ? 1 : 0;
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
  }
  if (type === 'boolean') {
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'number') return raw !== 0 && !Number.isNaN(raw);
    const s = String(raw ?? '').trim().toLowerCase();
    return s === 'true' || s === '1' || s === 'yes';
  }
  return raw === undefined || raw === null ? '' : String(raw);
}

/** Counts unbalanced parentheses across structured decision clauses (0 = balanced, >0 = unclosed "(", <0 = extra ")"). */
export function getDecisionParenBalance(
  clauses?: Array<{
    left?: string;
    right?: string;
    openParens?: number;
    closeParens?: number;
  }>
): number {
  if (!clauses || clauses.length === 0) return 0;
  let balance = 0;
  for (const clause of clauses) {
    if (!String(clause.left ?? '').trim() || !String(clause.right ?? '').trim()) continue;
    balance += Math.max(0, Math.floor(Number(clause.openParens ?? 0)));
    balance -= Math.max(0, Math.floor(Number(clause.closeParens ?? 0)));
    if (balance < 0) return balance;
  }
  return balance;
}

/** Builds a single boolean expression from structured AND/OR decision clauses with optional grouping parentheses. */
export function buildDecisionExpression(
  clauses?: Array<{
    left?: string;
    operator?: string;
    right?: string;
    combinator?: 'AND' | 'OR';
    openParens?: number;
    closeParens?: number;
  }>
): string {
  if (!clauses || clauses.length === 0) return '';
  const parts: string[] = [];
  clauses.forEach((clause) => {
    const left = String(clause.left ?? '').trim();
    const right = String(clause.right ?? '').trim();
    const op = String(clause.operator ?? '>=').trim() || '>=';
    if (!left || !right) return;
    const open = '('.repeat(Math.max(0, Math.floor(Number(clause.openParens ?? 0))));
    const close = ')'.repeat(Math.max(0, Math.floor(Number(clause.closeParens ?? 0))));
    const atom = `${open}${left} ${op} ${right}${close}`;
    if (parts.length === 0) {
      parts.push(atom);
    } else {
      const join = clause.combinator === 'OR' ? '||' : '&&';
      parts.push(`${join} ${atom}`);
    }
  });
  return parts.join(' ');
}

export class ExpressionError extends Error {}

interface Tok {
  type: 'num' | 'str' | 'ident' | 'op' | 'eof';
  value: string;
  pos: number;
}

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  min: (...a) => Math.min(...a),
  max: (...a) => Math.max(...a),
  abs: (a) => Math.abs(a),
  round: (a) => Math.round(a),
  floor: (a) => Math.floor(a),
  ceil: (a) => Math.ceil(a),
  pow: (a, b) => Math.pow(a, b),
};

function tokenize(input: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(input[i + 1] ?? ''))) {
      let j = i;
      while (j < input.length && /[0-9.]/.test(input[j])) j++;
      const raw = input.slice(i, j);
      if (Number.isNaN(Number(raw))) throw new ExpressionError(`Invalid number "${raw}"`);
      toks.push({ type: 'num', value: raw, pos: i });
      i = j;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      let value = '';
      while (j < input.length && input[j] !== quote) {
        value += input[j];
        j++;
      }
      if (j >= input.length) throw new ExpressionError('Unclosed string literal');
      toks.push({ type: 'str', value, pos: i });
      i = j + 1;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < input.length && /[A-Za-z0-9_.-]/.test(input[j])) j++;
      toks.push({ type: 'ident', value: input.slice(i, j).replace(/\.+$/, ''), pos: i });
      i = j;
      continue;
    }
    const two = input.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '&&', '||'].includes(two)) {
      toks.push({ type: 'op', value: two, pos: i });
      i += 2;
      continue;
    }
    if ('+-*/%<>!(),'.includes(ch)) {
      toks.push({ type: 'op', value: ch, pos: i });
      i++;
      continue;
    }
    throw new ExpressionError(`Unexpected character "${ch}" at position ${i + 1}`);
  }
  toks.push({ type: 'eof', value: '', pos: input.length });
  return toks;
}

export function truthy(value: EvaluationValue): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0 && !Number.isNaN(value);
  if (Array.isArray(value)) return value.length > 0;
  return value.length > 0;
}

function toNumber(value: EvaluationValue): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (Array.isArray(value)) throw new ExpressionError('A list cannot be used as a number. Use get(list, index) to read an item.');
  const n = Number(value);
  if (value.trim() === '' || Number.isNaN(n)) throw new ExpressionError(`Expected a number, got "${value}"`);
  return n;
}

class Parser {
  private idx = 0;

  constructor(private toks: Tok[], private ctx: ExprContext) {}

  private peek(): Tok {
    return this.toks[this.idx];
  }

  private next(): Tok {
    return this.toks[this.idx++];
  }

  private matchOp(...ops: string[]): string | null {
    const t = this.peek();
    if (t.type === 'op' && ops.includes(t.value)) {
      this.idx++;
      return t.value;
    }
    return null;
  }

  parse(): EvaluationValue {
    const value = this.parseOr();
    const t = this.peek();
    if (t.type !== 'eof') throw new ExpressionError(`Unexpected "${t.value}" at position ${t.pos + 1}`);
    return value;
  }

  private parseOr(): EvaluationValue {
    let left = this.parseAnd();
    while (this.matchOp('||')) {
      const right = this.parseAnd();
      left = truthy(left) || truthy(right);
    }
    return left;
  }

  private parseAnd(): EvaluationValue {
    let left = this.parseEquality();
    while (this.matchOp('&&')) {
      const right = this.parseEquality();
      left = truthy(left) && truthy(right);
    }
    return left;
  }

  private parseEquality(): EvaluationValue {
    let left = this.parseComparison();
    for (let op = this.matchOp('==', '!='); op; op = this.matchOp('==', '!=')) {
      const right = this.parseComparison();
      let equal: boolean;
      if (Array.isArray(left) || Array.isArray(right)) {
        equal =
          Array.isArray(left) &&
          Array.isArray(right) &&
          JSON.stringify(left) === JSON.stringify(right);
      } else if (typeof left === typeof right) {
        equal = left === right;
      } else if (typeof left === 'boolean' || typeof right === 'boolean') {
        equal = truthy(left) === truthy(right);
      } else {
        equal = toNumber(left) === toNumber(right);
      }
      left = op === '==' ? equal : !equal;
    }
    return left;
  }

  private parseComparison(): EvaluationValue {
    let left = this.parseAdditive();
    for (let op = this.matchOp('<', '<=', '>', '>='); op; op = this.matchOp('<', '<=', '>', '>=')) {
      const right = this.parseAdditive();
      if (Array.isArray(left) || Array.isArray(right)) {
        throw new ExpressionError('List values cannot be compared directly. Compare items with get(list, index).');
      }
      if (typeof left === 'string' && typeof right === 'string') {
        left = op === '<' ? left < right : op === '<=' ? left <= right : op === '>' ? left > right : left >= right;
      } else {
        const a = toNumber(left);
        const b = toNumber(right);
        left = op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : a >= b;
      }
    }
    return left;
  }

  private parseAdditive(): EvaluationValue {
    let left = this.parseMultiplicative();
    for (let op = this.matchOp('+', '-'); op; op = this.matchOp('+', '-')) {
      const right = this.parseMultiplicative();
      if (op === '+' && (typeof left === 'string' || typeof right === 'string')) {
        if (Array.isArray(left) || Array.isArray(right)) {
          throw new ExpressionError('Lists cannot be combined with text.');
        }
        left = String(left) + String(right);
      } else {
        const a = toNumber(left);
        const b = toNumber(right);
        left = op === '+' ? a + b : a - b;
      }
    }
    return left;
  }

  private parseMultiplicative(): EvaluationValue {
    let left = this.parseUnary();
    for (let op = this.matchOp('*', '/', '%'); op; op = this.matchOp('*', '/', '%')) {
      const right = this.parseUnary();
      const a = toNumber(left);
      const b = toNumber(right);
      if ((op === '/' || op === '%') && b === 0) throw new ExpressionError('Division by zero');
      left = op === '*' ? a * b : op === '/' ? a / b : a % b;
    }
    return left;
  }

  private parseUnary(): EvaluationValue {
    const op = this.matchOp('!', '-');
    if (op === '!') return !truthy(this.parseUnary());
    if (op === '-') return -toNumber(this.parseUnary());
    return this.parsePrimary();
  }

  private parsePrimary(): EvaluationValue {
    const t = this.next();
    if (t.type === 'num') return Number(t.value);
    if (t.type === 'str') return t.value;
    if (t.type === 'op' && t.value === '(') {
      const value = this.parseOr();
      const close = this.next();
      if (close.type !== 'op' || close.value !== ')') {
        throw new ExpressionError('Missing closing parenthesis');
      }
      return value;
    }
    if (t.type === 'ident') {
      if (t.value === 'true') return true;
      if (t.value === 'false') return false;
      if (this.peek().type === 'op' && this.peek().value === '(') {
        this.next(); // (
        const args: EvaluationValue[] = [];
        if (!(this.peek().type === 'op' && this.peek().value === ')')) {
          for (;;) {
            args.push(this.parseOr());
            if (this.matchOp(',')) continue;
            break;
          }
        }
        const close = this.next();
        if (close.type !== 'op' || close.value !== ')') {
          throw new ExpressionError(`Missing ")" after ${t.value}(...)`);
        }
        if (t.value === 'length') {
          if (args.length !== 1 || (typeof args[0] !== 'string' && !Array.isArray(args[0]))) {
            throw new ExpressionError('length() expects one string or list.');
          }
          return args[0].length;
        }
        if (t.value === 'get') {
          if (args.length !== 2 || !Array.isArray(args[0])) {
            throw new ExpressionError('get() expects a list and an index.');
          }
          const index = this.listIndex(args[1], args[0].length, 'get');
          const value = args[0][index];
          if (
            typeof value !== 'number' &&
            typeof value !== 'string' &&
            typeof value !== 'boolean'
          ) {
            throw new ExpressionError('get() can only read primitive list items.');
          }
          return value;
        }
        if (t.value === 'set') {
          if (args.length !== 3 || !Array.isArray(args[0])) {
            throw new ExpressionError('set() expects a list, an index, and a primitive value.');
          }
          const index = this.listIndex(args[1], args[0].length, 'set');
          const value = args[2];
          if (
            Array.isArray(value) ||
            (typeof value !== 'number' && typeof value !== 'string' && typeof value !== 'boolean')
          ) {
            throw new ExpressionError('set() can only store primitive list items.');
          }
          const updated = [...args[0]];
          updated[index] = value;
          return updated;
        }
        const fn = FUNCTIONS[t.value];
        if (!fn) throw new ExpressionError(`Unknown function "${t.value}"`);
        return fn(...args.map(toNumber));
      }
      return this.resolveIdentifier(t.value);
    }
    throw new ExpressionError(t.type === 'eof' ? 'Expression is incomplete' : `Unexpected "${t.value}"`);
  }

  private listIndex(value: EvaluationValue, length: number, fn: string): number {
    const index = toNumber(value);
    if (!Number.isInteger(index) || index < 0 || index >= length) {
      throw new ExpressionError(`${fn}() index must be an integer from 0 to ${length - 1}.`);
    }
    return index;
  }

  private resolveIdentifier(rawName: string): EvaluationValue {
    const name = rawName;
    if (name === 'token.amount' || name === 'amount') return this.ctx.token?.amount ?? 0;
    if (name === 'token.label') return this.ctx.token?.label ?? '';
    if (name === 'iteration') return this.ctx.iteration ?? 0;

    const extra = this.ctx.extra || {};
    const vars = this.ctx.vars || {};
    if (Object.prototype.hasOwnProperty.call(extra, name)) return toEvaluationValue(extra[name], name);
    if (Object.prototype.hasOwnProperty.call(vars, name)) return toEvaluationValue(vars[name], name);

    let path = name;
    if (path.startsWith('state.')) path = path.slice(6);
    if (path.startsWith('vars.')) {
      const parts = path.slice(5).split('.');
      const key = parts[0];
      let current: unknown;
      if (Object.prototype.hasOwnProperty.call(vars, key)) current = vars[key];
      else if (Object.prototype.hasOwnProperty.call(extra, key)) current = extra[key];
      else throw new ExpressionError(`Unknown variable "${key}"`);
      for (let i = 1; i < parts.length; i++) {
        if (current === null || current === undefined || typeof current !== 'object') {
          throw new ExpressionError(`Unknown field "${parts[i]}" on "${key}"`);
        }
        if (!Object.prototype.hasOwnProperty.call(current, parts[i])) {
          throw new ExpressionError(`Unknown field "${parts[i]}" on "${key}"`);
        }
        current = (current as Record<string, unknown>)[parts[i]];
      }
      return toEvaluationValue(current, name);
    }

    const parts = path.split('.');
    const root = parts[0];
    if (Object.prototype.hasOwnProperty.call(this.ctx.state, root)) {
      let current: any = this.ctx.state[root];
      if (parts.length === 1) {
        if (current && typeof current === 'object' && 'balance' in current) return current.balance;
        throw new ExpressionError(`"${name}" needs a field, for example ${root}.balance`);
      }
      for (let i = 1; i < parts.length; i++) {
        if (current === null || current === undefined || typeof current !== 'object') {
          throw new ExpressionError(`Unknown field "${parts[i]}" on "${root}"`);
        }
        if (!Object.prototype.hasOwnProperty.call(current, parts[i])) {
          throw new ExpressionError(`Unknown field "${parts[i]}" on "${root}"`);
        }
        current = current[parts[i]];
      }
      return toEvaluationValue(current, name);
    }

    // Bare nested path into a JSON variable, e.g. "payload.tier".
    if (
      parts.length > 1 &&
      (Object.prototype.hasOwnProperty.call(vars, root) ||
        Object.prototype.hasOwnProperty.call(extra, root))
    ) {
      let current: unknown = Object.prototype.hasOwnProperty.call(vars, root)
        ? vars[root]
        : extra[root];
      for (let i = 1; i < parts.length; i++) {
        if (current === null || current === undefined || typeof current !== 'object') {
          throw new ExpressionError(`Unknown field "${parts[i]}" on "${root}"`);
        }
        if (!Object.prototype.hasOwnProperty.call(current, parts[i])) {
          throw new ExpressionError(`Unknown field "${parts[i]}" on "${root}"`);
        }
        current = (current as Record<string, unknown>)[parts[i]];
      }
      return toEvaluationValue(current, name);
    }

    throw new ExpressionError(`Unknown name "${name}"`);
  }
}

export function evaluateExpression(
  expression: string,
  ctx: ExprContext
): { ok: true; value: EvaluationValue } | { ok: false; error: string } {
  const trimmed = expression.trim();
  if (!trimmed) return { ok: false, error: 'Expression is empty' };
  try {
    const tokens = tokenize(trimmed);
    const parser = new Parser(tokens, ctx);
    return { ok: true, value: parser.parse() };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid expression' };
  }
}

export function valueToText(value: unknown): string {
  if (typeof value === 'number') {
    return Number.isInteger(value) ? String(value) : String(Math.round(value * 10000) / 10000);
  }
  if (value !== null && typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

/**
 * Replaces `{{expr}}` placeholders in a text template with evaluated values
 * from the simulation context (variables, data store fields, token fields).
 * Leaves unrecognized placeholders untouched so templates never crash.
 */
export function interpolateTemplate(template: string, ctx: ExprContext): string {
  if (!template || !template.includes('{{')) return template;
  return template.replace(/\{\{([^}]+)\}\}/g, (match, rawExpr) => {
    const res = evaluateExpression(String(rawExpr).trim(), ctx);
    return res.ok ? valueToText(res.value) : match;
  });
}
