const config = {
  printWidth: 100,
  semi: true,
  singleQuote: false,
  trailingComma: "all",
  plugins: ["prettier-plugin-tailwindcss"],
  tailwindStylesheet: "./packages/ui/src/styles/prettier.css",
  tailwindFunctions: ["cn", "cva"],
};

export default config;
