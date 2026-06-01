import { describe, expect, it } from "vitest";
import { parseUserAgent } from "./parse-user-agent";

describe("parseUserAgent", () => {
  it("labels Chrome on macOS", () => {
    const ua = parseUserAgent(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    );
    expect(ua.platform).toBe("macOS");
    expect(ua.browser).toBe("Chrome");
    expect(ua.deviceType).toBe("desktop");
    expect(ua.label).toBe("macOS · Chrome");
  });

  it("labels Safari on iPhone with mobile device kind", () => {
    const ua = parseUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    );
    expect(ua.platform).toBe("iPhone");
    expect(ua.browser).toBe("Safari");
    expect(ua.deviceType).toBe("mobile");
    expect(ua.label).toBe("iPhone · Safari");
  });

  it("labels Safari on iPad with tablet device kind", () => {
    const ua = parseUserAgent(
      "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    );
    expect(ua.platform).toBe("iPad");
    expect(ua.browser).toBe("Safari");
    expect(ua.deviceType).toBe("tablet");
    expect(ua.label).toBe("iPad · Safari");
  });

  it("labels Firefox on Linux", () => {
    const ua = parseUserAgent(
      "Mozilla/5.0 (X11; Linux x86_64; rv:126.0) Gecko/20100101 Firefox/126.0",
    );
    expect(ua.platform).toBe("Linux");
    expect(ua.browser).toBe("Firefox");
    expect(ua.deviceType).toBe("desktop");
    expect(ua.label).toBe("Linux · Firefox");
  });

  it("labels Edge on Windows", () => {
    const ua = parseUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0",
    );
    expect(ua.platform).toBe("Windows");
    expect(ua.browser).toBe("Edge");
    expect(ua.label).toBe("Windows · Edge");
  });

  it("labels Chrome on Android phone as mobile", () => {
    const ua = parseUserAgent(
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
    );
    expect(ua.platform).toBe("Android");
    expect(ua.browser).toBe("Chrome");
    expect(ua.deviceType).toBe("mobile");
    expect(ua.label).toBe("Android · Chrome");
  });

  it("falls back for empty or unrecognized values", () => {
    expect(parseUserAgent(null).label).toBe("Unknown device");
    expect(parseUserAgent("").label).toBe("Unknown device");
    expect(parseUserAgent("not a browser").label).toBe("Unknown device");
  });
});
