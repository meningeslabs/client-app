"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, Upload, X } from "lucide-react";
import { Button } from "@meninges/ui";

/**
 * Optional paper-signature photo: sign on paper, photograph it, and the server
 * stores the image next to the authenticated electronic signature.
 */
export function SignaturePhoto({
  value,
  onChange,
  disabled,
}: {
  value: string | null;
  onChange: (next: string | null) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [stream]);

  function compress(source: CanvasImageSource, width: number, height: number) {
    const scale = Math.min(1, 1280 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  }

  function close() {
    stream?.getTracks().forEach((track) => track.stop());
    setStream(null);
    setOpen(false);
  }

  async function startCamera() {
    setError(null);
    setOpen(true);
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      setStream(media);
      if (video.current) {
        video.current.srcObject = media;
        await video.current.play();
      }
    } catch {
      setError("Camera is not available here. Upload a photo instead.");
    }
  }

  function capture() {
    const element = video.current;
    if (!element || !element.videoWidth) {
      setError("Camera is still starting. Try again in a second.");
      return;
    }
    onChange(compress(element, element.videoWidth, element.videoHeight));
    close();
  }

  async function fromFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose a JPG or PNG photo.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      onChange(compress(bitmap, bitmap.width, bitmap.height));
      bitmap.close();
      close();
    } catch {
      setError("That photo could not be read. Try another one.");
    }
  }

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-[10px] border border-border bg-surface p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value} alt="Your signature photo" className="h-12 w-20 rounded-[6px] border border-border object-contain" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-success">
            <Check className="size-3.5" aria-hidden /> Signature photo attached
          </p>
          <p className="text-[10.5px] text-muted-foreground">Stored with this agreement as supporting evidence.</p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          disabled={disabled}
          aria-label="Remove signature photo"
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-black/[0.05] hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={startCamera} disabled={disabled}>
          <Camera className="size-3.5" aria-hidden /> Photograph signature
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => fileInput.current?.click()} disabled={disabled}>
          <Upload className="size-3.5" aria-hidden /> Upload photo
        </Button>
      </div>
      <p className="text-[10.5px] leading-relaxed text-muted-foreground">
        Optional: sign on paper, photograph it, and we store the image with your electronic signature.
      </p>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => void fromFile(event.target.files?.[0] ?? null)}
      />

      {open ? (
        <div className="fixed inset-0 z-[60] flex flex-col bg-black/80 p-4 backdrop-blur-sm">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3 rounded-[16px] bg-surface p-3">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold">Photograph your signature</p>
              <button
                type="button"
                onClick={close}
                aria-label="Close camera"
                className="flex size-8 items-center justify-center rounded-full hover:bg-black/[0.05]"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="relative flex-1 overflow-hidden rounded-[12px] bg-black">
              <video ref={video} playsInline muted className="h-full w-full object-cover" />
              {!stream ? (
                <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-[12px] text-white/80">
                  {error ?? "Starting camera…"}
                </p>
              ) : null}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="md" className="flex-1" onClick={() => fileInput.current?.click()}>
                <Upload className="size-4" aria-hidden /> Upload
              </Button>
              <Button type="button" size="md" className="flex-1" onClick={capture} disabled={!stream}>
                <Camera className="size-4" aria-hidden /> Capture
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {error && !open ? <p className="text-[10.5px] text-error">{error}</p> : null}
    </div>
  );
}
