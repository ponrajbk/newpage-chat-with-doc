"use client";

import React, { FC, useState } from "react";
import { Check, Copy, ExternalLink, Info, Lightbulb, AlertTriangle, AlertOctagon } from "lucide-react";
import { Citation } from "@/lib/api";

interface CodeBlock {
  type: "code";
  language: string;
  code: string;
}

interface TableBlock {
  type: "table";
  headers: string[];
  alignments: ("left" | "center" | "right")[];
  rows: string[][];
}

type CalloutKind = "NOTE" | "TIP" | "WARNING" | "CAUTION" | "IMPORTANT" | "INFO";

interface CalloutBlock {
  type: "callout";
  kind: CalloutKind;
  content: string;
}

interface BlockquoteBlock {
  type: "blockquote";
  content: string;
}

interface HeadingBlock {
  type: "heading";
  level: number;
  text: string;
}

interface ListItem {
  text: string;
  isTask?: boolean;
  checked?: boolean;
  level: number;
}

interface ListBlock {
  type: "list";
  ordered: boolean;
  items: ListItem[];
}

interface HrBlock {
  type: "hr";
}

interface ParagraphBlock {
  type: "paragraph";
  text: string;
}

type MarkdownBlock =
  | CodeBlock
  | TableBlock
  | CalloutBlock
  | BlockquoteBlock
  | HeadingBlock
  | ListBlock
  | HrBlock
  | ParagraphBlock;

interface InlineOptions {
  citations?: Citation[];
  onCitationClick?: (citation: Citation) => void;
}

export function renderInline(
  text: string,
  keyPrefix = "inline",
  options?: InlineOptions
): React.ReactNode[] {
  if (!text) return [];

  // Match inline code, markdown links, citation pills [n], bold-italic, bold, italic, strike, highlight, <br>
  const tokenRegex =
    /(`[^`]+`)|(\[([^\]]+)\]\((https?:\/\/[^\s)]+|[^\s)]+)\))|(\[(\d+)\])|(\*\*\*[^*]+\*\*\*)|(\*\*[^*]+\*\*|__[^_]+__)|(\*[^*]+\*|_[^_]+_)|(~~[^~]+~~)|(==[^=]+==)|(<br\s*\/?>|\n)/g;

  const result: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIndex = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    const fullMatch = match[0];
    const matchIndex = match.index;

    if (matchIndex > lastIndex) {
      result.push(
        <React.Fragment key={`${keyPrefix}-t-${keyIndex++}`}>
          {text.substring(lastIndex, matchIndex)}
        </React.Fragment>
      );
    }

    if (match[1]) {
      const code = fullMatch.slice(1, -1);
      result.push(
        <code
          key={`${keyPrefix}-code-${keyIndex++}`}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-surface-muted text-accent font-mono text-xs border border-border-subtle"
        >
          {code}
        </code>
      );
    } else if (match[2]) {
      const label = match[3];
      const url = match[4];
      result.push(
        <a
          key={`${keyPrefix}-a-${keyIndex++}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline underline-offset-2 hover:opacity-80 transition-opacity font-medium inline-flex items-center gap-0.5"
        >
          {label}
          <ExternalLink className="w-3 h-3 inline-block opacity-75" />
        </a>
      );
    } else if (match[5]) {
      const cid = Number(match[6]);
      const found = options?.citations?.find((c) => c.citation_id === cid);
      result.push(
        <button
          key={`${keyPrefix}-cit-${keyIndex++}`}
          type="button"
          onClick={() => found && options?.onCitationClick?.(found)}
          disabled={!found}
          className={`mx-0.5 inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
            found
              ? "bg-accent-soft text-accent hover:bg-accent hover:text-white cursor-pointer"
              : "bg-surface-muted text-ink-muted cursor-default"
          }`}
          title={found ? `${found.filename}${found.page ? ` (p.${found.page})` : ""}` : `Source [${cid}]`}
        >
          [{cid}]
        </button>
      );
    } else if (match[7]) {
      const inner = fullMatch.slice(3, -3);
      result.push(
        <strong key={`${keyPrefix}-bi-${keyIndex++}`} className="font-bold italic text-ink">
          {renderInline(inner, `${keyPrefix}-bi-sub-${keyIndex}`, options)}
        </strong>
      );
    } else if (match[8]) {
      const inner = fullMatch.slice(2, -2);
      result.push(
        <strong key={`${keyPrefix}-b-${keyIndex++}`} className="font-semibold text-ink">
          {renderInline(inner, `${keyPrefix}-b-sub-${keyIndex}`, options)}
        </strong>
      );
    } else if (match[9]) {
      const inner = fullMatch.slice(1, -1);
      result.push(
        <em key={`${keyPrefix}-i-${keyIndex++}`} className="italic">
          {renderInline(inner, `${keyPrefix}-i-sub-${keyIndex}`, options)}
        </em>
      );
    } else if (match[10]) {
      const inner = fullMatch.slice(2, -2);
      result.push(
        <del key={`${keyPrefix}-del-${keyIndex++}`} className="line-through text-ink-muted">
          {renderInline(inner, `${keyPrefix}-del-sub-${keyIndex}`, options)}
        </del>
      );
    } else if (match[11]) {
      const inner = fullMatch.slice(2, -2);
      result.push(
        <mark
          key={`${keyPrefix}-mark-${keyIndex++}`}
          className="bg-status-warning/20 text-ink px-1 rounded"
        >
          {renderInline(inner, `${keyPrefix}-mark-sub-${keyIndex}`, options)}
        </mark>
      );
    } else if (match[12]) {
      result.push(<br key={`${keyPrefix}-br-${keyIndex++}`} />);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    result.push(
      <React.Fragment key={`${keyPrefix}-t-end`}>{text.substring(lastIndex)}</React.Fragment>
    );
  }

  return result;
}

function highlightCodeLine(line: string): React.ReactNode[] {
  const commentMatch = line.match(/^(\s*)(#|\/\/|\/\*)(.*)$/);
  if (commentMatch) {
    return [
      <span key="ws">{commentMatch[1]}</span>,
      <span key="comment" className="text-zinc-500 italic">
        {commentMatch[2]}
        {commentMatch[3]}
      </span>,
    ];
  }

  const tokenRegex =
    /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b(?:def|class|return|import|from|as|if|elif|else|for|while|try|except|finally|with|lambda|yield|async|await|const|let|var|function|export|default|type|interface|enum|public|private|static|true|false|null|undefined|None|True|False|self|new|in|is|not|and|or)\b)|(\b\d+(?:\.\d+)?\b)|(\b[a-zA-Z_$][a-zA-Z0-9_$]*(?=\s*\())/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<span key={`txt-${key++}`}>{line.substring(lastIndex, match.index)}</span>);
    }
    if (match[1]) {
      nodes.push(
        <span key={`str-${key++}`} className="text-emerald-300">
          {match[1]}
        </span>
      );
    } else if (match[2]) {
      nodes.push(
        <span key={`kw-${key++}`} className="text-pink-400 font-semibold">
          {match[2]}
        </span>
      );
    } else if (match[3]) {
      nodes.push(
        <span key={`num-${key++}`} className="text-amber-300">
          {match[3]}
        </span>
      );
    } else if (match[4]) {
      nodes.push(
        <span key={`fn-${key++}`} className="text-cyan-300">
          {match[4]}
        </span>
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push(<span key={`end-${key++}`}>{line.substring(lastIndex)}</span>);
  }
  return nodes;
}

const CodeBlockView: FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  }

  const lines = code.split("\n");

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-zinc-700 bg-zinc-950 text-zinc-100 shadow-sm">
      <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-900 border-b border-zinc-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-green-500/80 inline-block" />
          </span>
          <span className="rounded bg-zinc-800 text-zinc-300 text-[10px] px-1.5 py-0.5 uppercase font-mono">
            {language || "code"}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre className="p-3 overflow-x-auto font-mono text-xs leading-5">
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="table-row">
              <span className="table-cell pr-3 select-none text-zinc-600 text-right text-[11px]">
                {idx + 1}
              </span>
              <span className="table-cell whitespace-pre">{highlightCodeLine(line)}</span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
};

const CalloutView: FC<{
  kind: CalloutKind;
  content: string;
  options?: InlineOptions;
}> = ({ kind, content, options }) => {
  const configs: Record<
    CalloutKind,
    { title: string; border: string; bg: string; text: string; icon: React.ReactNode }
  > = {
    NOTE: {
      title: "Note",
      border: "border-sky-500/40",
      bg: "bg-sky-500/10",
      text: "text-sky-600 dark:text-sky-400",
      icon: <Info className="w-4 h-4" />,
    },
    INFO: {
      title: "Info",
      border: "border-sky-500/40",
      bg: "bg-sky-500/10",
      text: "text-sky-600 dark:text-sky-400",
      icon: <Info className="w-4 h-4" />,
    },
    TIP: {
      title: "Tip",
      border: "border-emerald-500/40",
      bg: "bg-emerald-500/10",
      text: "text-emerald-600 dark:text-emerald-400",
      icon: <Lightbulb className="w-4 h-4" />,
    },
    WARNING: {
      title: "Warning",
      border: "border-amber-500/40",
      bg: "bg-amber-500/10",
      text: "text-amber-600 dark:text-amber-400",
      icon: <AlertTriangle className="w-4 h-4" />,
    },
    CAUTION: {
      title: "Caution",
      border: "border-rose-500/40",
      bg: "bg-rose-500/10",
      text: "text-rose-600 dark:text-rose-400",
      icon: <AlertOctagon className="w-4 h-4" />,
    },
    IMPORTANT: {
      title: "Important",
      border: "border-purple-500/40",
      bg: "bg-purple-500/10",
      text: "text-purple-600 dark:text-purple-400",
      icon: <AlertTriangle className="w-4 h-4" />,
    },
  };

  const cfg = configs[kind] || configs.NOTE;

  return (
    <div className={`my-2.5 p-3 rounded-xl border ${cfg.border} ${cfg.bg} text-xs leading-relaxed`}>
      <div className={`flex items-center gap-1.5 font-semibold ${cfg.text} mb-1`}>
        {cfg.icon}
        <span>{cfg.title}</span>
      </div>
      <div className="text-ink pl-5">{renderInline(content, "callout", options)}</div>
    </div>
  );
};

function parseMarkdownBlocks(rawText: string): MarkdownBlock[] {
  const lines = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    const codeMatch = line.match(/^```(\w*)/);
    if (codeMatch) {
      const language = codeMatch[1] || "text";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].startsWith("```")) {
        i++;
      }
      blocks.push({ type: "code", language, code: codeLines.join("\n") });
      continue;
    }

    if (/^(?:[-*_]\s*){3,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?\s*[-:]+[-| :]*\|?\s*$/.test(lines[i + 1])
    ) {
      const parseCells = (row: string): string[] => {
        let clean = row.trim();
        if (clean.startsWith("|")) clean = clean.slice(1);
        if (clean.endsWith("|")) clean = clean.slice(0, -1);
        return clean.split("|").map((c) => c.trim());
      };

      const headers = parseCells(line);
      const alignCells = parseCells(lines[i + 1]);
      const alignments = alignCells.map((cell) => {
        const left = cell.startsWith(":");
        const right = cell.endsWith(":");
        if (left && right) return "center";
        if (right) return "right";
        return "left";
      }) as ("left" | "center" | "right")[];

      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|")) {
        const rowCells = parseCells(lines[i]);
        if (rowCells.some((c) => c.length > 0)) {
          rows.push(rowCells);
        }
        i++;
      }
      blocks.push({ type: "table", headers, alignments, rows });
      continue;
    }

    if (line.startsWith(">")) {
      const quoteLines: string[] = [];
      let isCallout = false;
      let calloutKind: CalloutKind = "NOTE";

      const firstLineContent = line.replace(/^>\s*/, "").trim();
      const calloutMatch = firstLineContent.match(
        /^\[!(NOTE|INFO|TIP|WARNING|CAUTION|IMPORTANT|DANGER)\]/i
      );
      if (calloutMatch) {
        isCallout = true;
        const rawKind = calloutMatch[1].toUpperCase();
        calloutKind = (rawKind === "DANGER" ? "CAUTION" : rawKind) as CalloutKind;
        const remainder = firstLineContent
          .replace(/^\[!(NOTE|INFO|TIP|WARNING|CAUTION|IMPORTANT|DANGER)\]/i, "")
          .trim();
        if (remainder) quoteLines.push(remainder);
      } else {
        quoteLines.push(firstLineContent);
      }
      i++;

      while (i < lines.length && lines[i].startsWith(">")) {
        quoteLines.push(lines[i].replace(/^>\s*/, ""));
        i++;
      }

      blocks.push(
        isCallout
          ? { type: "callout", kind: calloutKind, content: quoteLines.join("\n").trim() }
          : { type: "blockquote", content: quoteLines.join("\n").trim() }
      );
      continue;
    }

    const listMatch = line.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      const isOrdered = /^\d+\./.test(listMatch[2]);
      const items: ListItem[] = [];

      while (i < lines.length) {
        const currentLine = lines[i];
        const match = currentLine.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
        if (!match) {
          if (items.length > 0 && currentLine.startsWith("   ") && currentLine.trim()) {
            items[items.length - 1].text += " " + currentLine.trim();
            i++;
            continue;
          }
          break;
        }

        const indent = match[1].length;
        const itemContent = match[3];
        const taskMatch = itemContent.match(/^\[([ xX])\]\s+(.*)$/);
        if (taskMatch) {
          items.push({
            text: taskMatch[2],
            isTask: true,
            checked: taskMatch[1].toLowerCase() === "x",
            level: Math.floor(indent / 2),
          });
        } else {
          items.push({
            text: itemContent,
            isTask: false,
            level: Math.floor(indent / 2),
          });
        }
        i++;
      }

      blocks.push({ type: "list", ordered: isOrdered, items });
      continue;
    }

    if (!trimmed) {
      i++;
      continue;
    }

    const paragraphLines: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("```") &&
      !lines[i].startsWith(">") &&
      !lines[i].match(/^(#{1,6})\s+/) &&
      !lines[i].match(/^(\s*)([-*+]|\d+\.)\s+/) &&
      !/^(?:[-*_]\s*){3,}$/.test(lines[i].trim()) &&
      !lines[i].includes("|")
    ) {
      paragraphLines.push(lines[i]);
      i++;
    }
    blocks.push({ type: "paragraph", text: paragraphLines.join("\n") });
  }

  return blocks;
}

export interface MarkupRendererProps {
  content: string;
  citations?: Citation[];
  onCitationClick?: (citation: Citation) => void;
  className?: string;
}

export const MarkupRenderer: FC<MarkupRendererProps> = ({
  content,
  citations,
  onCitationClick,
  className = "",
}) => {
  if (!content) return null;

  const blocks = parseMarkdownBlocks(content);
  const inlineOpts: InlineOptions = { citations, onCitationClick };

  return (
    <div className={`text-sm leading-relaxed text-ink break-words ${className}`}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "code":
            return <CodeBlockView key={idx} language={block.language} code={block.code} />;

          case "callout":
            return (
              <CalloutView
                key={idx}
                kind={block.kind}
                content={block.content}
                options={inlineOpts}
              />
            );

          case "blockquote":
            return (
              <blockquote
                key={idx}
                className="my-2.5 pl-3 py-1 border-l-2 border-accent bg-surface-muted/60 rounded-r italic text-ink-muted text-xs md:text-sm"
              >
                {renderInline(block.content, `bq-${idx}`, inlineOpts)}
              </blockquote>
            );

          case "heading": {
            const headingContent = renderInline(block.text, `h-${idx}`, inlineOpts);
            switch (block.level) {
              case 1:
                return (
                  <h1
                    key={idx}
                    className="text-base md:text-lg font-bold text-ink mt-3 mb-1.5 pb-1 border-b border-border-subtle"
                  >
                    {headingContent}
                  </h1>
                );
              case 2:
                return (
                  <h2
                    key={idx}
                    className="text-sm md:text-base font-bold text-ink mt-2.5 mb-1 pb-0.5 border-b border-border-subtle/70"
                  >
                    {headingContent}
                  </h2>
                );
              case 3:
                return (
                  <h3 key={idx} className="text-sm font-semibold text-ink mt-2 mb-0.5">
                    {headingContent}
                  </h3>
                );
              default:
                return (
                  <h4
                    key={idx}
                    className="text-xs font-semibold uppercase tracking-wider text-ink-muted mt-1.5 mb-0.5"
                  >
                    {headingContent}
                  </h4>
                );
            }
          }

          case "table": {
            const getAlignmentClass = (align?: "left" | "center" | "right"): string => {
              if (align === "center") return "text-center";
              if (align === "right") return "text-right";
              return "text-left";
            };
            return (
              <div
                key={idx}
                className="overflow-x-auto my-2.5 rounded-xl border border-border-subtle"
              >
                <table className="min-w-full divide-y divide-border-subtle text-xs">
                  <thead className="bg-surface-muted text-ink">
                    <tr>
                      {block.headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          className={`px-3 py-2 font-semibold ${getAlignmentClass(
                            block.alignments[hIdx]
                          )}`}
                        >
                          {renderInline(h, `th-${idx}-${hIdx}`, inlineOpts)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle bg-surface-elevated">
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-surface-muted/50 transition-colors">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3 py-1.5 text-ink ${getAlignmentClass(
                              block.alignments[cIdx]
                            )}`}
                          >
                            {renderInline(cell, `td-${idx}-${rIdx}-${cIdx}`, inlineOpts)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }

          case "list": {
            const hasTask = block.items.some((item) => item.isTask);
            if (hasTask) {
              return (
                <ul key={idx} className="space-y-1 my-2 pl-0.5 text-sm">
                  {block.items.map((item, lIdx) => (
                    <li
                      key={lIdx}
                      style={{ marginLeft: `${item.level * 16}px` }}
                      className="flex items-start gap-2"
                    >
                      <input
                        type="checkbox"
                        readOnly
                        checked={item.checked}
                        className="mt-1 rounded border-border-subtle pointer-events-none accent-accent"
                      />
                      <span className={item.checked ? "line-through text-ink-muted" : "text-ink"}>
                        {renderInline(item.text, `task-${idx}-${lIdx}`, inlineOpts)}
                      </span>
                    </li>
                  ))}
                </ul>
              );
            }

            if (block.ordered) {
              return (
                <ol key={idx} className="list-decimal pl-5 space-y-1 my-2 text-sm text-ink">
                  {block.items.map((item, lIdx) => (
                    <li key={lIdx} style={{ marginLeft: `${item.level * 12}px` }}>
                      {renderInline(item.text, `ol-${idx}-${lIdx}`, inlineOpts)}
                    </li>
                  ))}
                </ol>
              );
            }

            return (
              <ul key={idx} className="list-disc pl-5 space-y-1 my-2 text-sm text-ink">
                {block.items.map((item, lIdx) => (
                  <li key={lIdx} style={{ marginLeft: `${item.level * 12}px` }}>
                    {renderInline(item.text, `ul-${idx}-${lIdx}`, inlineOpts)}
                  </li>
                ))}
              </ul>
            );
          }

          case "hr":
            return <hr key={idx} className="my-3 border-border-subtle" />;

          case "paragraph":
            return (
              <p key={idx} className="my-1.5 text-ink leading-relaxed">
                {renderInline(block.text, `p-${idx}`, inlineOpts)}
              </p>
            );

          default:
            return null;
        }
      })}
    </div>
  );
};

export default MarkupRenderer;
