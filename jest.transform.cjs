const esbuild = require("esbuild");

module.exports = {
  process(sourceText, sourcePath) {
    const loader = sourcePath.endsWith(".tsx")
      ? "tsx"
      : sourcePath.endsWith(".ts")
        ? "ts"
        : "js";

    const result = esbuild.transformSync(sourceText, {
      loader,
      format: "cjs",
      target: "es2022",
      jsx: "automatic",
      sourcemap: "inline",
      sourcefile: sourcePath,
      define: {
        "import.meta.env": "{}",
      },
    });

    return {
      code: result.code,
      map: result.map,
    };
  },
};
