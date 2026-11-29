"use client";

import { useState } from "react";
import { X } from "lucide-react";

type AngleMode = "DEG" | "RAD";
type Token = { kind: "number" | "identifier" | "operator" | "left" | "right"; value: string };

const keyRows = [
  [
    { label: "sin", value: "sin(" },
    { label: "cos", value: "cos(" },
    { label: "tan", value: "tan(" },
    { label: "ln", value: "ln(" },
    { label: "log", value: "log(" },
  ],
  [
    { label: "√", value: "sqrt(" },
    { label: "x²", value: "^2" },
    { label: "^", value: "^" },
    { label: "(", value: "(" },
    { label: ")", value: ")" },
  ],
  [
    { label: "7", value: "7" },
    { label: "8", value: "8" },
    { label: "9", value: "9" },
    { label: "÷", value: "/" },
    { label: "DEL", value: "DEL" },
  ],
  [
    { label: "4", value: "4" },
    { label: "5", value: "5" },
    { label: "6", value: "6" },
    { label: "×", value: "*" },
    { label: "AC", value: "AC" },
  ],
  [
    { label: "1", value: "1" },
    { label: "2", value: "2" },
    { label: "3", value: "3" },
    { label: "−", value: "-" },
    { label: "!", value: "!" },
  ],
  [
    { label: "0", value: "0" },
    { label: ".", value: "." },
    { label: "π", value: "π" },
    { label: "e", value: "e" },
    { label: "+", value: "+" },
  ],
];

function tokenize(expression: string): Token[] {
  const pattern = /\s*(\d+(?:\.\d*)?(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|[a-z]+|π|[+\-*/^!()])/iy;
  const tokens: Token[] = [];
  let position = 0;

  while (position < expression.length) {
    pattern.lastIndex = position;
    const match = pattern.exec(expression);
    if (!match || !match[1]) throw new Error("Check the expression");

    const value = match[1];
    if (/^\d|^\./.test(value)) {
      tokens.push({ kind: "number", value });
    } else if (value === "(") {
      tokens.push({ kind: "left", value });
    } else if (value === ")") {
      tokens.push({ kind: "right", value });
    } else if (/^[a-z]+$/i.test(value) || value === "π") {
      tokens.push({ kind: "identifier", value });
    } else {
      tokens.push({ kind: "operator", value });
    }
    position = pattern.lastIndex;
  }

  return tokens;
}

class ExpressionParser {
  private position = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly angleMode: AngleMode,
  ) {}

  parse(): number {
    const result = this.parseAdditive();
    if (this.position !== this.tokens.length) throw new Error("Check the expression");
    return result;
  }

  private parseAdditive(): number {
    let value = this.parseMultiplicative();
    while (this.match("+") || this.match("-")) {
      const operator = this.previous().value;
      const right = this.parseMultiplicative();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }

  private parseMultiplicative(): number {
    let value = this.parseUnary();
    while (this.match("*") || this.match("/")) {
      const operator = this.previous().value;
      const right = this.parseUnary();
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  }

  private parseUnary(): number {
    if (this.match("+")) return this.parseUnary();
    if (this.match("-")) return -this.parseUnary();
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    if (this.match("^")) return base ** this.parseUnary();
    return base;
  }

  private parsePostfix(): number {
    let value = this.parsePrimary();
    while (this.match("!")) {
      if (!Number.isInteger(value) || value < 0 || value > 170) {
        throw new Error("Factorial needs a whole number from 0 to 170");
      }
      let result = 1;
      for (let factor = 2; factor <= value; factor += 1) result *= factor;
      value = result;
    }
    return value;
  }

  private parsePrimary(): number {
    const token = this.advance();
    if (!token) throw new Error("Enter an expression");

    if (token.kind === "number") {
      const value = Number(token.value);
      if (!Number.isFinite(value)) throw new Error("Invalid number");
      return value;
    }

    if (token.kind === "left") {
      const value = this.parseAdditive();
      this.expect(")");
      return value;
    }

    if (token.kind !== "identifier") throw new Error("Check the expression");
    if (token.value === "π") return Math.PI;
    if (token.value === "e") return Math.E;

    this.expect("(");
    const argument = this.parseAdditive();
    this.expect(")");
    const radians = this.angleMode === "DEG" ? (argument * Math.PI) / 180 : argument;

    switch (token.value.toLowerCase()) {
      case "sin":
        return Math.sin(radians);
      case "cos":
        return Math.cos(radians);
      case "tan":
        return Math.tan(radians);
      case "sqrt":
        return Math.sqrt(argument);
      case "ln":
        return Math.log(argument);
      case "log":
        return Math.log10(argument);
      default:
        throw new Error(`Unknown function: ${token.value}`);
    }
  }

  private expect(value: string) {
    if (!this.match(value)) throw new Error(`Expected "${value}"`);
  }

  private match(value: string) {
    if (this.tokens[this.position]?.value !== value) return false;
    this.position += 1;
    return true;
  }

  private advance() {
    const token = this.tokens[this.position];
    if (token) this.position += 1;
    return token;
  }

  private previous(): Token {
    const token = this.tokens[this.position - 1];
    if (!token) throw new Error("Check the expression");
    return token;
  }
}

function evaluateExpression(expression: string, angleMode: AngleMode) {
  if (!expression.trim()) throw new Error("Enter an expression");
  const value = new ExpressionParser(tokenize(expression), angleMode).parse();
  if (!Number.isFinite(value)) throw new Error("Result is outside the calculator range");
  return value;
}

function formatResult(value: number) {
  return Number(value.toPrecision(12)).toString();
}

export function ScientificCalculator({ onClose }: { onClose: () => void }) {
  const [expression, setExpression] = useState("");
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [angleMode, setAngleMode] = useState<AngleMode>("DEG");

  function press(value: string) {
    if (value === "AC") {
      setExpression("");
      setResult(null);
      setError(null);
      return;
    }
    if (value === "DEL") {
      setExpression((current) => Array.from(current).slice(0, -1).join(""));
      setResult(null);
      setError(null);
      return;
    }
    if (value === "=") {
      try {
        setResult(evaluateExpression(expression, angleMode));
        setError(null);
      } catch (evaluationError) {
        setResult(null);
        setError(evaluationError instanceof Error ? evaluationError.message : "Invalid expression");
      }
      return;
    }

    const startsNewExpression =
      /^[0-9.(πe]/.test(value) ||
      ["sin(", "cos(", "tan(", "ln(", "log(", "sqrt("].includes(value);
    const base =
      result === null ? expression : startsNewExpression ? "" : formatResult(result);
    setExpression(base + value);
    setResult(null);
    setError(null);
  }

  return (
    <section
      aria-label="Scientific calculator"
      className="fixed bottom-16 right-4 top-20 z-[55] max-h-[calc(100vh-7rem)] w-[min(23rem,calc(100vw-2rem))] overflow-y-auto border border-[#9eafbf] bg-[#f2f5f8] shadow-[0_18px_48px_rgba(13,31,49,0.28)] lg:bottom-20 lg:right-[320px] lg:top-auto"
    >
      <header className="flex items-center justify-between bg-[#203b56] px-4 py-3 text-white">
        <h2 className="text-sm font-bold">Scientific calculator</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close calculator"
          className="flex h-8 w-8 items-center justify-center text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="p-3">
        <div className="flex items-center justify-between border border-[#c7d1dc] bg-white px-2 py-1.5">
          <span className="text-[11px] font-semibold text-slate-500">Angle</span>
          <div className="flex gap-1" role="group" aria-label="Angle mode">
            {(["DEG", "RAD"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={angleMode === mode}
                onClick={() => setAngleMode(mode)}
                className={`min-w-11 px-2 py-1 text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#1761a0] ${angleMode === mode ? "bg-[#dceaf5] text-[#174b79]" : "text-slate-500 hover:bg-slate-100"}`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div
          aria-live="polite"
          aria-label="Calculator display"
          className="mt-2 min-h-20 border border-[#aebbc8] bg-white px-3 py-2 text-right"
        >
          <p className="min-h-6 break-all text-xs text-slate-500">{expression || "0"}</p>
          <p className="mt-1 break-all font-mono text-2xl font-semibold leading-8 text-[#13263d]">
            {result === null ? " " : formatResult(result)}
          </p>
        </div>
        {error && <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">{error}</p>}

        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {keyRows.flat().map((key) => {
            const isFunction = ["sin(", "cos(", "tan(", "ln(", "log(", "sqrt(", "^2", "^", "!"].includes(key.value);
            const isOperator = ["/", "*", "-", "+"].includes(key.value);
            const isClear = key.value === "AC";
            return (
              <button
                key={`${key.label}-${key.value}`}
                type="button"
                onClick={() => press(key.value)}
                aria-label={key.label === "DEL" ? "Delete last character" : key.label === "AC" ? "Clear calculator" : key.label}
                className={`min-h-9 border px-1 text-sm font-semibold shadow-[0_1px_1px_rgba(20,40,60,0.08)] transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1761a0] ${isClear ? "border-red-200 bg-red-50 text-red-800 hover:bg-red-100" : isOperator ? "border-[#c7d1dc] bg-[#e4ebf2] text-[#173c61] hover:bg-[#d8e3ed]" : isFunction ? "border-[#c7d1dc] bg-[#eaf0f5] text-[#315370] hover:bg-[#dce6ee]" : "border-[#c7d1dc] bg-white text-[#1b2b3d] hover:bg-[#f5f8fa]"}`}
              >
                {key.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => press("=")}
            className="col-span-5 min-h-11 border border-emerald-800 bg-emerald-700 text-sm font-bold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          >
            Calculate
          </button>
        </div>
      </div>
    </section>
  );
}
