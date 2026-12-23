// Full lesson text. Import this only from server files, so each page sends just its own lesson to the browser.
// Inline code in text uses `backticks`. Fields:
//   idea, detail (paragraphs), points, code + explain (lines under the code),
//   examples: [{ title, code, explain }], trap, tryit, qa: [[question, answer]]
// code and explain are optional. Every other field is required.
import js from "./js";
import react from "./react";
import node from "./node";
import sql from "./sql";
import build from "./build";

export const lessonText = { ...js, ...react, ...node, ...sql, ...build };
