"use client";

import React from "react";
import type { PlatformId } from "@/lib/types";

export function PlatformLogo({ platform, className = "w-5 h-5" }: { platform: PlatformId; className?: string }) {
  switch (platform) {
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-5.8Z" fill="#FF0033" />
          <path d="M9.6 15.6 15.8 12 9.6 8.4v7.2Z" fill="#fff" />
        </svg>
      );
    case "spotify":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <circle cx="12" cy="12" r="12" fill="#1DB954" />
          <path d="M17.5 16.9a.9.9 0 0 1-1.2.3c-3.3-2-7.5-2.5-12.4-1.4a.9.9 0 1 1-.4-1.7c5.4-1.2 10-.7 13.7 1.6.4.2.5.8.3 1.2Zm1.5-3.2a1.1 1.1 0 0 1-1.5.4c-3.8-2.3-9.6-3-14.1-1.6a1.1 1.1 0 0 1-.6-2.1c5.1-1.6 11.5-.8 15.8 1.8.5.3.7 1 .4 1.5Zm.1-3.4C14.6 7.6 7.1 7.4 2.8 8.7a1.3 1.3 0 1 1-.8-2.5c5-1.5 13.3-1.2 18.5 1.9a1.3 1.3 0 0 1-1.4 2.2Z" fill="#000" />
        </svg>
      );
    case "soundcloud":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <path d="M1.2 14.3c-.2 0-.4.2-.4.4v2.7c0 .2.2.4.4.4s.4-.2.4-.4v-2.7c0-.2-.2-.4-.4-.4Zm2.2-1.8c-.3 0-.5.2-.5.5v4.3c0 .3.2.5.5.5s.5-.2.5-.5V13c0-.3-.2-.5-.5-.5Zm2.3-.9c-.3 0-.6.2-.6.6v5.1c0 .3.3.6.6.6s.6-.3.6-.6v-5.1c0-.4-.3-.6-.6-.6Zm2.4-1.4c-.4 0-.7.3-.7.7v6.4c0 .4.3.7.7.7s.7-.3.7-.7v-6.4c0-.4-.3-.7-.7-.7Zm11.7 1.9a4 4 0 0 0-1.4.2 5.9 5.9 0 0 0-5.8-5 5.6 5.6 0 0 0-2 .4c-.3.1-.4.3-.4.6v9.1c0 .3.2.6.5.6h9.1a3.4 3.4 0 0 0 0-6.9Z" fill="#FF5500" />
        </svg>
      );
    case "vimeo":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <path d="M23.9 6.4c-.1 2.3-1.7 5.5-4.9 9.5-3.3 4.2-6 6.3-8.3 6.3-1.4 0-2.6-1.3-3.6-3.9L5.2 11c-.7-2.6-1.5-3.9-2.3-3.9-.2 0-.8.4-1.9 1.1L0 6.8c1.2-1 2.3-2.1 3.5-3.1 1.6-1.4 2.8-2.1 3.6-2.2 1.9-.2 3.1 1.1 3.5 3.9.5 3 .8 4.9 1 5.6.5 2.5 1.1 3.7 1.8 3.7.5 0 1.3-.8 2.3-2.4 1-1.6 1.5-2.8 1.6-3.7.1-1.4-.4-2.1-1.6-2.1-.6 0-1.2.1-1.8.4 1.2-3.9 3.5-5.8 6.8-5.7 2.5.1 3.6 1.7 3.2 5.2Z" fill="#1AB7EA" />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.5v13.7a2.9 2.9 0 1 1-2-2.8V9.3a6.4 6.4 0 1 0 5.5 6.3V8.7a8.3 8.3 0 0 0 4.8 1.5V6.8c-.3 0-.7 0-1-.1Z" fill="currentColor" />
          <path d="M18.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-1v.5a4.8 4.8 0 0 0 3.8 4.2c.3.1.7.1 1 .1v-.1Z" fill="#25F4EE" />
          <path d="M15.8 8.7v6.9a6.4 6.4 0 0 1-6.4 6.4 6.4 6.4 0 0 0 7.4-6.3V8.8l-1-.1Z" fill="#FE2C55" />
        </svg>
      );
    case "twitch":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <path d="M4 2 2 6v14h5v3h3l3-3h4l5-5V2H4Zm16 12-3 3h-5l-3 3v-3H5V4h15v10ZM15 7h2v5h-2V7Zm-5 0h2v5h-2V7Z" fill="#9146FF" />
        </svg>
      );
    case "apple_music":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <rect width="24" height="24" rx="6" fill="url(#amg)" />
          <defs>
            <linearGradient id="amg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FA233B" />
              <stop offset="100%" stopColor="#FB5C74" />
            </linearGradient>
          </defs>
          <path d="M16.5 6v9.1a2.6 2.6 0 1 1-1.6-2.4V8.5l-5.3 1.2v6.6a2.6 2.6 0 1 1-1.6-2.4V7.3l8.5-1.9V6Z" fill="#fff" />
        </svg>
      );
    case "anghami":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <circle cx="12" cy="12" r="11" fill="#8C2BFF" />
          <path d="M12 6a6 6 0 1 0 6 6h-2.2a3.8 3.8 0 1 1-3.8-3.8V6Z" fill="#fff" />
          <circle cx="12" cy="12" r="1.8" fill="#00E5FF" />
        </svg>
      );
    case "deezer":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <rect x="2" y="15" width="3.5" height="5" rx="0.8" fill="#A238FF" />
          <rect x="6.5" y="11" width="3.5" height="9" rx="0.8" fill="#FF0092" />
          <rect x="11" y="7" width="3.5" height="13" rx="0.8" fill="#FFED00" />
          <rect x="15.5" y="10" width="3.5" height="10" rx="0.8" fill="#00C7F2" />
          <rect x="20" y="4" width="2.5" height="16" rx="0.8" fill="#00D97E" />
        </svg>
      );
    case "dailymotion":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <rect width="24" height="24" rx="5" fill="#0066DC" />
          <path d="M15.6 5.5v4.3a4 4 0 0 0-3-1.2 4.7 4.7 0 1 0 3 8.2v1.2h2.8V5.5h-2.8Zm-2.5 10a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6Z" fill="#fff" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      );
  }
}

export function TechLogo({ id, className = "w-7 h-7" }: { id: string; className?: string }) {
  switch (id) {
    case "nextjs":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <circle cx="12" cy="12" r="11" fill="#000" stroke="#fff" strokeWidth="1" />
          <path d="M16.5 17.8 9.2 8.2H7.8v7.6h1.3V9.9l6.3 8.3 1.1-.4ZM14.9 8.2h1.3v6.2l-1.3-1.7V8.2Z" fill="#fff" />
        </svg>
      );
    case "react":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="2.1" fill="#61DAFB" />
          <ellipse cx="12" cy="12" rx="10" ry="4" stroke="#61DAFB" strokeWidth="1.4" />
          <ellipse cx="12" cy="12" rx="10" ry="4" stroke="#61DAFB" strokeWidth="1.4" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="10" ry="4" stroke="#61DAFB" strokeWidth="1.4" transform="rotate(120 12 12)" />
        </svg>
      );
    case "typescript":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <rect width="24" height="24" rx="4" fill="#3178C6" />
          <path d="M5 11.2h6.8v1.7H9.3V19H7.4v-6.1H5v-1.7Zm8.2 5.9c.6.4 1.4.7 2.2.7.9 0 1.4-.4 1.4-.9 0-.6-.5-.9-1.6-1.3-1.6-.6-2.5-1.4-2.5-2.7 0-1.5 1.2-2.6 3.1-2.6.9 0 1.7.2 2.2.5l-.5 1.5c-.4-.2-1-.4-1.7-.4-.8 0-1.2.4-1.2.8 0 .6.5.8 1.7 1.3 1.7.6 2.4 1.5 2.4 2.7 0 1.6-1.2 2.7-3.3 2.7-1 0-2-.3-2.6-.6l.4-1.7Z" fill="#fff" />
        </svg>
      );
    case "tailwind":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <path d="M12 6c-2.7 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.8.2 1.3.7 1.9 1.3 1 1 2.1 2.2 4.6 2.2 2.7 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.8-.2-1.3-.7-1.9-1.3C15.6 7.2 14.5 6 12 6Zm-5 6c-2.7 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.8.2 1.3.7 1.9 1.3 1 1 2.1 2.2 4.6 2.2 2.7 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.8-.2-1.3-.7-1.9-1.3C10.6 13.2 9.5 12 7 12Z" fill="#38BDF8" />
        </svg>
      );
    case "framer":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <path d="M5 2h14v7h-7L5 2Zm0 7h7l7 7H5V9Zm0 7h7v6l-7-6Z" fill="#BB4BFF" />
        </svg>
      );
    case "postgres":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <circle cx="12" cy="12" r="11" fill="#336791" />
          <path d="M12 5.5c-3.5 0-5.8 2-5.8 5.2 0 2.6 1.2 4.6 2.8 5.4.2 1.8.8 2.9 1.9 2.9.8 0 1.3-.5 1.5-1.5.6.2 1.3.2 2 0 .4 1.3 1.1 2 2.1 2 .7 0 1.2-.3 1.5-.8-.7-.1-1.2-.6-1.3-1.7 1-1 1.6-2.9 1.6-5.2 0-3.8-2.3-6.3-6.3-6.3Z" fill="#fff" />
        </svg>
      );
    case "drizzle":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <rect width="24" height="24" rx="5" fill="#111" />
          <path d="m6 15 3-7m3 9 3-7m2 4 2-5" stroke="#C5F74F" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "pdfjs":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <rect width="24" height="24" rx="5" fill="#E11D48" />
          <path d="M6 16V8h3.2a2.4 2.4 0 0 1 0 4.8H7.8V16H6Zm1.8-4.7h1.3a.9.9 0 0 0 0-1.8H7.8v1.8Zm5 4.7V8h2.6a3.7 3.7 0 0 1 0 8h-2.6Z" fill="#fff" />
        </svg>
      );
    case "tesseract":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="3" y="3" width="18" height="18" rx="3" stroke="#10B981" strokeWidth="1.8" />
          <rect x="7" y="7" width="10" height="10" rx="1.5" stroke="#34D399" strokeWidth="1.6" />
          <path d="M3 3l4 4m14-4-4 4M3 21l4-4m14 4-4-4" stroke="#10B981" strokeWidth="1.4" />
        </svg>
      );
    case "pwa":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <rect width="24" height="24" rx="5" fill="#5A0FC8" />
          <text x="12" y="15" textAnchor="middle" fill="#fff" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">PWA</text>
        </svg>
      );
    case "zustand":
      return (
        <svg viewBox="0 0 24 24" className={className}>
          <circle cx="12" cy="12" r="11" fill="#443E38" />
          <circle cx="8" cy="9" r="2.2" fill="#E3B341" />
          <circle cx="16" cy="9" r="2.2" fill="#E3B341" />
          <ellipse cx="12" cy="14" rx="5" ry="4" fill="#F5D78E" />
          <circle cx="10.4" cy="13" r=".8" fill="#222" />
          <circle cx="13.6" cy="13" r=".8" fill="#222" />
        </svg>
      );
    case "webaudio":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect width="24" height="24" rx="5" fill="#0EA5E9" />
          <path d="M4 12h2l2-5 3 10 3-8 2 5 2-2h2" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "opfs":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect width="24" height="24" rx="5" fill="#F59E0B" />
          <path d="M5 8a2 2 0 0 1 2-2h3l2 2h5a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8Z" fill="#fff" />
        </svg>
      );
    case "fuse":
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="11" fill="#6366F1" />
          <circle cx="11" cy="11" r="4" stroke="#fff" strokeWidth="2" />
          <path d="m14.2 14.2 3.5 3.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
          <path d="m9 12 2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

export function UsePlayerMark({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none">
      <defs>
        <linearGradient id="upMarkG" x1="0" y1="0" x2="40" y2="40">
          <stop offset="0%" stopColor="var(--up-c1)" />
          <stop offset="50%" stopColor="var(--up-c2)" />
          <stop offset="100%" stopColor="var(--up-c3)" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#upMarkG)" fillOpacity="0.22" stroke="url(#upMarkG)" strokeWidth="1.6" />
      <circle cx="20" cy="20" r="11" stroke="url(#upMarkG)" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 3" />
      <path d="M16.5 13.5 27.5 20l-11 6.5v-13Z" fill="url(#upMarkG)" />
    </svg>
  );
}
