import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import Tesseract from "tesseract.js";

interface BillCameraProps {
  onCapture: (file: File | null) => void;
  onAmountDetected: (amount: number) => void;
  onProcessingChange?: (processing: boolean) => void;
  onDone?: () => void;
}

const extractTotalBill = (text: string): number | null => {
  const lines = text
    .split("\n")
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l && !/sub\s*-?\s*total/.test(l));

  const patterns = [/grand\s*total/, /amount\s*due|net\s*payable/, /\btotal\b/];

  for (const pattern of patterns) {
    // search from the bottom, where the final total usually is
    for (const line of [...lines].reverse()) {
      if (!pattern.test(line)) continue;
      const numbers = line.match(/\d[\d,]*(\.\d{1,2})?/g);
      if (numbers) return Number(numbers[numbers.length - 1].replace(/,/g, ""));
    }
  }
  return null;
};

export function BillCamera({
  onCapture,
  onAmountDetected,
  onProcessingChange,
  onDone,
}: BillCameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [detectedAmount, setDetectedAmount] = useState<number | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setIsStreaming(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const startCamera = async () => {
    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 } },
      });
      if (!videoRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      videoRef.current.srcObject = stream;
      streamRef.current = stream;
      setIsStreaming(true);
    } catch (error) {
      console.error(error);
      setCameraError("Could not access camera. Try file upload instead.");
    }
  };

  const processFile = async (file: File) => {
    setPreviewUrl(URL.createObjectURL(file));
    setDetectedAmount(null);
    onCapture(file); // parent keeps the File for upload
    setIsProcessing(true);
    onProcessingChange?.(true);

    try {
      const { data } = await Tesseract.recognize(file, "eng");
      const amount = extractTotalBill(data.text);

      if (amount !== null && amount > 0) {
        setDetectedAmount(amount);
        onAmountDetected(amount);
        toast.success(`Amount detected: ${amount.toFixed(2)}`);
      } else {
        toast.error("Total not found. Enter the amount manually.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to process bill image");
    } finally {
      setIsProcessing(false);
      onProcessingChange?.(false);
    }
  };

  const captureImage = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (!blob) return toast.error("Capture failed");
        stopCamera();
        processFile(
          new File([blob], `bill-${Date.now()}.jpg`, { type: "image/jpeg" }),
        );
      },
      "image/jpeg",
      0.9,
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Select an image");
    if (file.size > 2 * 1024 * 1024) return toast.error("Maximum size is 2 MB");
    stopCamera();
    processFile(file);
  };

  const reset = () => {
    setPreviewUrl(null);
    setDetectedAmount(null);
    onCapture(null);
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto">
      <div className="w-full aspect-video bg-gray-100 rounded-xl overflow-hidden flex items-center justify-center relative">
        {/* always mounted so the ref exists */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={isStreaming ? "w-full h-full object-cover" : "hidden"}
        />

        {previewUrl && (
          <img src={previewUrl} alt="Bill" className="w-full h-full object-contain" />
        )}

        {!isStreaming && !previewUrl &&
          (cameraError ? (
            <div className="text-center p-4 text-red-500">
              <CameraOff className="w-12 h-12 mx-auto mb-2" />
              {cameraError}
            </div>
          ) : (
            <Camera className="w-16 h-16 text-gray-400" />
          ))}

        {isProcessing && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
      />

      <div className="flex gap-2">
        {isStreaming ? (
          <>
            <Button type="button" onClick={captureImage}>Capture Bill</Button>
            <Button type="button" variant="outline" onClick={stopCamera}>Cancel</Button>
          </>
        ) : previewUrl ? (
          <>
            <Button type="button" variant="outline" onClick={reset} disabled={isProcessing}>
              Retake
            </Button>
            <Button type="button" onClick={onDone} disabled={isProcessing}>
              {detectedAmount !== null ? `Use ${detectedAmount.toFixed(2)}` : "Use Image"}
            </Button>
          </>
        ) : (
          <>
            <Button type="button" onClick={startCamera}>
              <Camera className="mr-2 h-4 w-4" /> Use Camera
            </Button>
            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" /> Upload File
            </Button>
          </>
        )}
      </div>
    </div>
  );
}