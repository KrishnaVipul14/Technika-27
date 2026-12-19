"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** Entry ticket QR (value from the backend's `/…/qr` endpoint), shown at the gate. */
export function TicketQr({ value, ticketId, className = "" }: { value: string; ticketId?: string; className?: string }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let live = true;
    QRCode.toDataURL(value, { margin: 1, width: 360, errorCorrectionLevel: "M" })
      .then((url) => live && setSrc(url))
      .catch(() => live && setSrc(""));
    return () => {
      live = false;
    };
  }, [value]);

  if (!src) return null;
  return (
    <figure className={`inline-flex flex-col items-center gap-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL, nothing to optimise */}
      <img src={src} alt="Entry ticket QR code" width={180} height={180} className="rounded-lg bg-white p-2" />
      <figcaption className="font-jakarta text-[11px] text-current opacity-80">
        Show this at the gate{ticketId ? ` · ${ticketId}` : ""}
      </figcaption>
    </figure>
  );
}
