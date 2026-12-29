import { createHash } from "node:crypto";
export const uuid = (key) =>
  createHash("sha256")
    .update("catarium-v1/" + key)
    .digest("hex")
    .slice(0, 32)
    .replace(
      /^(........)(....).(...).(...)(............)$/,
      "$1-$2-4$3-8$4-$5",
    );
