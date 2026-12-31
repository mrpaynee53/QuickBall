import {
  BufferSource,
  BufferTarget,
  CanvasSource,
  EncodedAudioPacketSource,
  EncodedPacketSink,
  Input,
  MP4,
  Mp4OutputFormat,
  Output,
  canEncodeVideo,
} from "mediabunny";
import { CRESTS } from "../../lib/club";
import type { Side, TeamStats } from "../../engine/match/types";

export type Victory = {
  names: Record<Side, string>;
  logos: Record<Side, string | null>;
  score: Record<Side, number>;
  stats: Record<Side, TeamStats>;
};

const lime = "#c0ff36";
const ink = "#05111f";
const white = "#f6fbff";
const fps = 60;
const side = 720;

async function badge(ctx: CanvasRenderingContext2D, logo: string | null, x: number, name: string) {
  if (logo && /^data:image\/(webp|png|jpeg);base64,/.test(logo)) {
    const img = new Image();
    img.src = logo;
    try {
      await img.decode();
      const ratio = 76 / Math.max(img.width, img.height);
      const w = img.width * ratio,
        h = img.height * ratio;
      ctx.drawImage(img, x - w / 2, 316 - h / 2, w, h);
      return;
    } catch {
      /* Use the initial for an unreadable badge. */
    }
  }
  const preset = logo?.startsWith("preset:") ? CRESTS[logo.slice(7)] : null;
  ctx.save();
  ctx.translate(x - 39, 277);
  ctx.scale(1.625, 1.625);
  ctx.fillStyle = preset?.bg ?? "#14314b";
  ctx.strokeStyle = preset?.fg ?? white;
  ctx.lineWidth = 1.5;
  const shield = new Path2D("M24 2l20 6v18c0 11-9 17-20 20C13 43 4 37 4 26V8z");
  ctx.fill(shield);
  ctx.stroke(shield);
  ctx.fillStyle = ctx.strokeStyle;
  if (preset) {
    ctx.translate(10, 9);
    ctx.scale(1.17, 1.17);
    ctx.fill(new Path2D(preset.d), "evenodd");
  } else {
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(Array.from(name)[0] ?? "Q", 24, 26);
  }
  ctx.restore();
}

// Paint once at double resolution. Only the public score sheet goes into the clip.
export async function poster({ names, score, stats, logos }: Victory) {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1920;
  const c = canvas.getContext("2d")!;
  c.scale(2, 2);
  c.translate(140, 120);
  const glow = c.createRadialGradient(390, 170, 0, 300, 280, 553);
  glow.addColorStop(0, "#12626b");
  glow.addColorStop(0.65, "#092439");
  glow.addColorStop(1, ink);
  c.fillStyle = glow;
  c.fillRect(-140, -120, 800, 960);
  c.strokeStyle = "#d9fffa14";
  for (let i = -900; i < 800; i += 17) {
    c.beginPath();
    c.moveTo(i, 840);
    c.lineTo(i + 660, -120);
    c.stroke();
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  function text(value: string, x: number, y: number, size: number, color = white, max = 410) {
    c.fillStyle = color;
    c.font = "italic 900 " + size + "px Arial, sans-serif";
    c.fillText(value, x, y, max);
  }
  c.save();
  c.translate(128, 117);
  c.rotate(0.055);
  c.shadowColor = "#0007";
  c.shadowBlur = 28;
  c.shadowOffsetY = 12;
  c.fillStyle = lime;
  c.fillRect(-118, -94, 236, 188);
  c.shadowColor = "transparent";
  text("KASET ÖYLE", 0, -53, 30, ink, 207);
  text("ÇEKİLMEZ", 0, -14, 35, ink, 207);
  text("BÖYLE ÇEKİLİR", 0, 45, 29, ink, 212);
  c.fillRect(-99, 64, 196, 3);
  c.restore();
  text("QUICKBALL", 369, 134, 35, white, 192);
  text("ONLINE  /  MS", 369, 167, 15, lime);
  c.fillStyle = ink;
  c.beginPath();
  c.roundRect(29, 225, 436, 453, 14);
  c.fill();
  text("MAÇ SONUCU", 247, 253, 16, lime);
  const home = score.home > score.away;
  await badge(c, logos.home, 109, names.home);
  await badge(c, logos.away, 385, names.away);
  text(String(score.home), 201, 321, 69, home ? lime : white, 59);
  text("–", 247, 319, 32, "#96aaba");
  text(String(score.away), 293, 321, 69, home ? white : lime, 59);
  text(names.home, 140, 383, 21, white, 188);
  text(names.away, 354, 383, 21, white, 188);
  c.fillStyle = lime;
  c.fillRect(29, 410, 436, 48);
  text((home ? names.home : names.away).toLocaleUpperCase("tr-TR") + " KAZANDI", 247, 436, 23, ink, 401);
  const rows = [
    ["possession", "TOPLA OYNAMA"],
    ["shots", "ŞUT"],
    ["shotsOnTarget", "İSABETLİ ŞUT"],
    ["corners", "KORNER"],
  ] as const;
  rows.forEach(([key, label], i) => {
    const y = 491 + i * 48;
    const a = stats.home[key],
      b = stats.away[key];
    text(label, 247, y, 14, "#bcd4e4", 125);
    text(String(a), 157, y, 20);
    text(String(b), 337, y, 20);
    c.fillStyle = "#25bbec";
    c.fillRect(70, y + 16, 354, 4);
    c.fillStyle = lime;
    c.fillRect(70, y + 16, 354 * (a + b ? a / (a + b) : 0.5), 4);
  });
  text("QUICKBALL", 247, 712, 22, lime);
  return canvas;
}

// One sampled camera position, zoom, rotation and light level per source frame.
type Motion = [number, number, number, number, number];
export function draw(c: CanvasRenderingContext2D, sheet: HTMLCanvasElement, [x, y, k, angle, light]: Motion) {
  c.fillStyle = ink;
  c.fillRect(0, 0, side, side);
  c.save();
  c.translate(side / 2, side / 2);
  c.rotate(angle);
  c.scale((k * side) / 480, (k * side) / 480);
  c.drawImage(sheet, -140 - x, -120 - y, 800, 960);
  c.restore();
  c.globalAlpha = Math.abs(light);
  c.fillStyle = light > 0 ? "#fff8e9" : "#000";
  c.fillRect(0, 0, side, side);
  c.globalAlpha = 1;
}

export async function renderVictory(data: Victory, progress: (n: number) => void, signal: AbortSignal) {
  const bitrate = 3_200_000;
  const config = { width: side, height: side, bitrate };
  const codec = (await canEncodeVideo("avc", config)) ? "avc" : "vp9";
  if (codec === "vp9" && !(await canEncodeVideo(codec, config))) throw Error("Video encoder unavailable");
  const [sheet, sound, motion] = await Promise.all([
    poster(data),
    fetch("/victory.m4a", { signal }),
    fetch("/victory-motion.json", { signal }),
  ]);
  if (!sound.ok || !motion.ok) throw Error("Video assets unavailable");
  const frames: Motion[] = await motion.json();
  const input = new Input({ source: new BufferSource(await sound.arrayBuffer()), formats: [MP4] });
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true })!;
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target: new BufferTarget(),
  });
  const video = new CanvasSource(canvas, { codec, bitrate, keyFrameInterval: 1 });
  const audio = new EncodedAudioPacketSource("aac");
  output.addVideoTrack(video, { frameRate: fps });
  output.addAudioTrack(audio);
  try {
    const track = await input.getPrimaryAudioTrack();
    const decoderConfig = await track?.getDecoderConfig();
    if (!track || !decoderConfig) throw Error("Missing audio");
    await output.start();
    for await (const packet of new EncodedPacketSink(track).packets()) {
      signal.throwIfAborted();
      if (packet.timestamp >= 0) await audio.add(packet, { decoderConfig });
    }
    audio.close();
    for (let i = 0; i < frames.length; i++) {
      signal.throwIfAborted();
      draw(ctx, sheet, frames[i]);
      await video.add(i / fps, 1 / fps);
      if (i % 30 === 0) progress(Math.floor((i * 100) / frames.length));
    }
    await output.finalize();
    return new File([output.target.buffer!], "QuickBall-" + data.score.home + "-" + data.score.away + ".mp4", {
      type: "video/mp4",
    });
  } catch (err) {
    if (output.state === "started") await output.cancel();
    throw err;
  } finally {
    input.dispose();
  }
}
