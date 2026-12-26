import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
export default function config(phase: string) {
  return {
    distDir:
      phase === PHASE_DEVELOPMENT_SERVER || process.env.VERCEL === "1"
        ? ".next"
        : "build",
  };
}
