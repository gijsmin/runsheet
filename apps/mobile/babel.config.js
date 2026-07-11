module.exports = (api) => {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      // Inlines drizzle-kit's generated .sql migration files as strings.
      ["inline-import", { extensions: [".sql"] }],
    ],
  };
};
