import sharp from "sharp";

const source = "/Users/alfredtackie-quaye/.codex/generated_images/01a27a4b-5c8d-79c0-aec8-bf5ff9ed7ac8/exec-b151a6b8-649b-4f81-8e5a-9db5a4b05cd6.png";
const implementation = "design-qa-desktop.png";
const width = 720;
const height = 512;

const [left, right] = await Promise.all([
  sharp(source).resize(width, height, { fit: "cover", position: "top" }).png().toBuffer(),
  sharp(implementation).extract({ left: 0, top: 0, width: 1440, height: 1024 }).resize(width, height).png().toBuffer(),
]);

await sharp({
  create: { width: width * 2, height, channels: 4, background: "#f7f2e8" },
})
  .composite([
    { input: left, left: 0, top: 0 },
    { input: right, left: width, top: 0 },
  ])
  .png()
  .toFile("design-qa-comparison.png");
