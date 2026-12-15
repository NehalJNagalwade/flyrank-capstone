import React from "react";

interface StreamingMarkdownProps {
  content: string;
  isStreaming?: boolean;
}

type BlockPart =
  | { type: "code"; language: string; code: string; incomplete: boolean }
  | { type: "text"; content: string };

function splitCodeFences(raw: string): BlockPart[] {
  const parts: BlockPart[] = [];
  const lines = raw.split("\n");
  let inFence = false;
  let currentLang = "";
  let buffer: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!inFence && trimmed.startsWith("```")) {
      if (buffer.length > 0) {
        parts.push({ type: "text", content: buffer.join("\n") });
        buffer = [];
      }
      inFence = true;
      currentLang = trimmed.slice(3).trim();
    } else if (inFence && trimmed.startsWith("```")) {
      parts.push({
        type: "code",
        language: currentLang,
        code: buffer.join("\n"),
        incomplete: false,
      });
      inFence = false;
      currentLang = "";
      buffer = [];
    } else {
      buffer.push(line);
    }
  }

  if (inFence) {
    parts.push({
      type: "code",
      language: currentLang,
      code: buffer.join("\n"),
      incomplete: true,
    });
  } else if (buffer.length > 0) {
    parts.push({ type: "text", content: buffer.join("\n") });
  }

  return parts;
}

/**
 * Buffers incomplete inline bold (`**`) and inline code (`` ` ``) delimiters while streaming
 * so partial markdown markers never distort layout before their closing token arrives.
 */
function renderInlineSafe(text: string, isStreaming: boolean): React.ReactNode[] {
  let working = text;
  let trailingBuffered = "";

  if (isStreaming) {
    const backtickMatches = working.match(/`/g);
    if (backtickMatches && backtickMatches.length % 2 === 1) {
      const lastIdx = working.lastIndexOf("`");
      trailingBuffered = working.slice(lastIdx);
      working = working.slice(0, lastIdx);
    }

    const boldMatches = working.match(/\*\*/g);
    if (boldMatches && boldMatches.length % 2 === 1) {
      const lastIdx = working.lastIndexOf("**");
      trailingBuffered = working.slice(lastIdx) + trailingBuffered;
      working = working.slice(0, lastIdx);
    } else if (working.endsWith("*")) {
      trailingBuffered = "*" + trailingBuffered;
      working = working.slice(0, -1);
    }
  }

  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = tokenRegex.exec(working);
  let keyIdx = 0;

  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push(working.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={`code-${keyIdx++}`}
          className="rounded border border-neutral-200 bg-neutral-100 px-1.5 py-0.5 font-mono text-[12px] text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-neutral-100"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={`bold-${keyIdx++}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    }
    lastIndex = match.index + token.length;
    match = tokenRegex.exec(working);
  }

  if (lastIndex < working.length) {
    nodes.push(working.slice(lastIndex));
  }

  if (trailingBuffered) {
    nodes.push(
      <span key="buffered-tail" className="opacity-80">
        {trailingBuffered}
      </span>
    );
  }

  return nodes;
}

export const StreamingMarkdown: React.FC<StreamingMarkdownProps> = ({
  content,
  isStreaming = false,
}) => {
  const blocks = splitCodeFences(content);

  return (
    <div className="space-y-2 text-sm leading-relaxed break-words">
      {blocks.map((block, blockIdx) => {
        if (block.type === "code") {
          return (
            <div
              key={`fence-${blockIdx}`}
              className="overflow-x-auto rounded-xl border border-neutral-200 bg-neutral-100 dark:border-[#262626] dark:bg-black"
            >
              {(block.language || block.incomplete) && (
                <div className="flex items-center justify-between border-b border-neutral-200 px-3 py-1 text-[11px] font-mono text-neutral-500 dark:border-[#262626]">
                  <span>{block.language || "code"}</span>
                  {block.incomplete && <span>streaming...</span>}
                </div>
              )}
              <pre className="p-3 font-mono text-xs leading-relaxed text-neutral-900 dark:text-neutral-100">
                <code>{block.code}</code>
              </pre>
            </div>
          );
        }

        const lines = block.content.split("\n");
        return (
          <div key={`txt-${blockIdx}`} className="space-y-1.5">
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) {
                return <div key={`sp-${lineIdx}`} className="h-1" aria-hidden="true" />;
              }
              if (trimmed.startsWith("### ")) {
                return (
                  <h4 key={`h3-${lineIdx}`} className="font-display text-sm font-bold">
                    {renderInlineSafe(trimmed.slice(4), isStreaming)}
                  </h4>
                );
              }
              if (trimmed.startsWith("## ")) {
                return (
                  <h3 key={`h2-${lineIdx}`} className="font-display text-base font-bold">
                    {renderInlineSafe(trimmed.slice(3), isStreaming)}
                  </h3>
                );
              }
              if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                return (
                  <div key={`ul-${lineIdx}`} className="flex items-start gap-2 pl-1">
                    <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
                    <span className="min-w-0 flex-1">
                      {renderInlineSafe(trimmed.slice(2), isStreaming)}
                    </span>
                  </div>
                );
              }
              return (
                <p key={`p-${lineIdx}`} className="min-w-0">
                  {renderInlineSafe(line, isStreaming)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
