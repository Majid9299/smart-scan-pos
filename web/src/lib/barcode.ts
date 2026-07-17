import { BrowserMultiFormatReader } from "@zxing/browser";

export interface BarcodeHit {
  rawValue: string;
  format: string;
}

// Prefers the native BarcodeDetector API (zero dependencies, hardware
// accelerated on supported browsers/OSes). Falls back to ZXing (pure JS,
// works everywhere, slightly slower) when BarcodeDetector is unavailable.
export class BarcodeScanner {
  private nativeDetector: any | null = null;
  private zxingReader: BrowserMultiFormatReader | null = null;

  async init() {
    const w = window as any;
    if ("BarcodeDetector" in w) {
      try {
        const formats = await w.BarcodeDetector.getSupportedFormats();
        this.nativeDetector = new w.BarcodeDetector({ formats });
        return;
      } catch {
        // fall through to zxing
      }
    }
    this.zxingReader = new BrowserMultiFormatReader();
  }

  get engine(): "native" | "zxing" {
    return this.nativeDetector ? "native" : "zxing";
  }

  async detect(video: HTMLVideoElement): Promise<BarcodeHit | null> {
    if (this.nativeDetector) {
      const barcodes = await this.nativeDetector.detect(video);
      if (barcodes.length === 0) return null;
      return { rawValue: barcodes[0].rawValue, format: barcodes[0].format };
    }

    if (this.zxingReader) {
      try {
        const result = await this.zxingReader.decodeOnceFromVideoElement(
          video
        );
        return { rawValue: result.getText(), format: result.getBarcodeFormat().toString() };
      } catch {
        return null;
      }
    }

    return null;
  }
}
