import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Relative base: the same build works at any path.
export default defineConfig({ base: "./", plugins: [react()] });
