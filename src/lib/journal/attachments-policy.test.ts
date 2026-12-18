import { describe, expect, it } from "vitest";
import { MAX_ATTACHMENT_BYTES, checkAttachment, detectImageType, displayNameFor } from "./attachments-policy";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);

describe("file type from magic bytes", () => {
  it("recognises PNG, JPEG and WebP by their leading bytes", () => {
    expect(detectImageType(PNG)?.mime).toBe("image/png");
    expect(detectImageType(JPEG)?.mime).toBe("image/jpeg");
    expect(detectImageType(WEBP)?.mime).toBe("image/webp");
  });

  it("refuses an HTML or SVG file, whatever its name says", () => {
    const html = new TextEncoder().encode("<!DOCTYPE html><script>alert(1)</script>");
    expect(detectImageType(html)).toBeNull();
    expect(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });

  it("refuses a RIFF file that is not WebP (a WAV audio file)", () => {
    const wav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]);
    expect(detectImageType(wav)).toBeNull();
  });
});

describe("size, count and emptiness", () => {
  it("accepts an image at exactly the limit and refuses one byte more", () => {
    const atLimit = new Uint8Array(MAX_ATTACHMENT_BYTES);
    atLimit.set(PNG, 0);
    expect(checkAttachment(atLimit, 0).ok).toBe(true);
    const over = new Uint8Array(MAX_ATTACHMENT_BYTES + 1);
    over.set(PNG, 0);
    expect(checkAttachment(over, 0)).toEqual({ ok: false, message: "Screenshots must be 5 MB or smaller." });
  });

  it("refuses an empty file", () => {
    expect(checkAttachment(new Uint8Array(0), 0).ok).toBe(false);
  });

  it("refuses the seventh screenshot on one trade", () => {
    expect(checkAttachment(PNG, 5).ok).toBe(true);
    expect(checkAttachment(PNG, 6)).toEqual({ ok: false, message: "A trade can have up to 6 screenshots." });
  });
});

describe("display names", () => {
  it("removes path separators and control characters, and falls back to a generic name", () => {
    expect(displayNameFor("../../etc/passwd")).toBe("....etcpasswd");
    expect(displayNameFor("chart\u0000\u001f.png")).toBe("chart.png");
    expect(displayNameFor("   ")).toBe("screenshot");
    expect(displayNameFor(null)).toBe("screenshot");
  });
});

import { screenshotUploadsEnabled } from "./attachments-policy";
describe("screenshot upload gate", () => {
  it("is off in production until a durable private store exists, and on elsewhere", () => {
    expect(screenshotUploadsEnabled("production")).toBe(false);
    expect(screenshotUploadsEnabled("development")).toBe(true);
    expect(screenshotUploadsEnabled("test")).toBe(true);
  });
});
