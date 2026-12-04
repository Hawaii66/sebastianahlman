import type { ContextInterface } from "@sebastianahlman/ctx";

export type LogMeta = Record<string, unknown>;
export type LogLevel = "debug" | "info" | "warn" | "error";

export type Logger = {
  debug(message: string, meta?: LogMeta): void;
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, meta?: LogMeta): void;
  child(bindings: LogMeta): Logger;
};

export type ILogger = ContextInterface<"log", Logger>;

const levelOrder: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export type CreateLoggerOptions = {
  service: string;
  level?: LogLevel;
  bindings?: LogMeta;
};

export function createLogger(options: CreateLoggerOptions): Logger {
  const minLevel = options.level ?? "info";
  const baseBindings: LogMeta = {
    service: options.service,
    ...options.bindings,
  };

  const write = (level: LogLevel, message: string, meta?: LogMeta) => {
    if (levelOrder[level] < levelOrder[minLevel]) {
      return;
    }

    const entry = {
      level,
      message,
      time: new Date().toISOString(),
      ...baseBindings,
      ...meta,
    };

    const line = JSON.stringify(entry);
    if (level === "error") {
      console.error(line);
      return;
    }
    if (level === "warn") {
      console.warn(line);
      return;
    }
    console.log(line);
  };

  const logger: Logger = {
    debug: (message, meta) => write("debug", message, meta),
    info: (message, meta) => write("info", message, meta),
    warn: (message, meta) => write("warn", message, meta),
    error: (message, meta) => write("error", message, meta),
    child: (bindings) =>
      createLogger({
        service: options.service,
        level: minLevel,
        bindings: { ...options.bindings, ...bindings },
      }),
  };

  return logger;
}
