import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("src/assets/css");
  eleventyConfig.addPassthroughCopy("src/assets/js");
  eleventyConfig.addPassthroughCopy("src/assets/favicon.svg");
  eleventyConfig.addPassthroughCopy("src/assets/steve.svg");
  eleventyConfig.addPassthroughCopy("src/assets/logo.svg");
  // Self-hosted fonts (no third-party requests from a kids' site)
  eleventyConfig.addPassthroughCopy({
    "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2": "assets/fonts/inter.woff2",
    "node_modules/@fontsource-variable/pixelify-sans/files/pixelify-sans-latin-wght-normal.woff2": "assets/fonts/pixelify.woff2",
    "node_modules/@fontsource/silkscreen/files/silkscreen-latin-700-normal.woff2": "assets/fonts/silkscreen.woff2",
  });

  // Every <img> in the output becomes a responsive <picture> (webp + original, several widths).
  // Images that live outside the repo (/media/..., /live/...) carry `eleventy:ignore`.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["webp", "jpeg"],
    widths: [480, 960, 1600],
    htmlOptions: { imgAttributes: { loading: "lazy", decoding: "async" } },
    sharpOptions: { animated: true },
    failOnError: false,   // a missing image (e.g. CMS page pointing at a deleted file) must not break the build
  });

  eleventyConfig.addGlobalData("year", () => new Date().getFullYear());
  eleventyConfig.addGlobalData("buildTime", () => Date.now());
  eleventyConfig.addFilter("head", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("isActive", (url, current) =>
    url === "/" ? current === "/" : (current || "").startsWith(url));

  return {
    // Template engines stay at 11ty defaults (Markdown uses Liquid): CMS-edited pages rely on it.
    dir: { input: "src", output: "docs", includes: "_includes" },
  };
}
