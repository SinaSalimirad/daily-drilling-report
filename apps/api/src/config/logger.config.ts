import type { LogixlysiaConfig } from "logixlysia";

export const logixlysiaConfig: LogixlysiaConfig = {
  showStartupMessage: false,

  showContextTree: true,
  contextDepth: 2,
  slowThreshold: 500,
  verySlowThreshold: 1000,

  timestamp: {
    translateTime: "yyyy-mm-dd HH:MM:ss.SSS",
  },

  customLogFormat: "{now} {level} {duration} {method} {pathname} {status}",

  logFilter: {
    level: ["INFO", "WARNING", "DEBUG", "ERROR"],
  },

  logFilePath: "./logs/app.log",
  logRotation: {
    maxSize: "10m", // Rotate when file reaches 10MB
    maxFiles: "7d", // Keep logs for 7 days
    compress: true, // Compress rotated logs
  },
};

// showStartupMessage: true,
//         startupMessageFormat: 'banner',
//         showContextTree: true,
//         contextDepth: 2,
//         slowThreshold: 500,
//         verySlowThreshold: 1000,
//         timestamp: {
//           translateTime: 'yyyy-mm-dd HH:MM:ss.SSS'
//         }
