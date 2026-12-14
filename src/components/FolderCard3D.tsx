"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MoreHorizontal, Copy, Pencil, Trash2, FolderOpen, Music2, Film, Image as ImageIcon, FileText } from "lucide-react";

const IMAGE_POSITIONS = [
  { x: -64, rotate: -14 },
  { x: -32, rotate: -7 },
  { x: 0, rotate: 0 },
  { x: 32, rotate: 7 },
  { x: 64, rotate: 14 },
];

interface FolderCard3DProps {
  title: string;
  subtitle: string;
  count: number;
  countLabel?: string;
  images: (string | undefined)[];
  badge?: React.ReactNode;
  accentIcon?: "music" | "video" | "image" | "pdf" | "folder";
  onClick?: () => void;
  onRename?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
}

export function FolderCard3D({
  title,
  subtitle,
  count,
  countLabel = "عنصر",
  images,
  badge,
  accentIcon = "folder",
  onClick,
  onRename,
  onDuplicate,
  onDelete,
}: FolderCard3DProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isActive = isHovered || menuOpen;

  const validImages = images.filter(Boolean) as string[];
  const FallbackIcon =
    accentIcon === "music" ? Music2 : accentIcon === "video" ? Film : accentIcon === "image" ? ImageIcon : accentIcon === "pdf" ? FileText : FolderOpen;

  return (
    <div
      className="group relative w-full max-w-[288px] mx-auto cursor-pointer select-none"
      style={{ perspective: "1200px", zIndex: isActive ? 30 : 1 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        if (!menuOpen) setIsHovered(false);
      }}
      onClick={() => {
        if (!menuOpen) onClick?.();
      }}
    >
      <div className="relative w-full" style={{ perspective: "1200px" }}>
        {/* Back panel — literal Folders UI spring physics */}
        <motion.div
          className="relative z-0 rounded-2xl overflow-visible"
          animate={{
            rotateX: isActive ? 15 : 0,
          }}
          transition={{ type: "spring", stiffness: 200, damping: 25, mass: 0.8 }}
          style={{
            height: "212px",
            background: "rgba(30, 30, 36, 0.92)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            transformStyle: "preserve-3d",
            transformOrigin: "center bottom",
          }}
        >
          <motion.div
            className="absolute inset-0"
            animate={{ rotateX: isActive ? -15 : 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 25, mass: 0.8 }}
            style={{ transformStyle: "flat", transformOrigin: "center bottom" }}
          >
            {[0, 1, 2, 3, 4].map((imgIndex) => {
              const pos = IMAGE_POSITIONS[imgIndex];
              const centerIndex = 2;
              const dist = Math.abs(imgIndex - centerIndex);
              const zIndex = 10 - dist;
              const brightness = dist === 0 ? 1 : dist === 1 ? 0.62 : 0.36;
              const blur = dist === 0 ? 0 : dist === 1 ? 0.5 : 1.4;
              const yOffset = -14 * (1 - dist / centerIndex);
              const scale = dist === 0 ? 1.04 : dist === 1 ? 0.94 : 0.86;
              const xPos = isActive ? pos.x * 1.38 : pos.x;
              const yPos = isActive ? -10 + yOffset : 10 + yOffset;
              const rot = isActive ? pos.rotate * 1.3 : pos.rotate;
              const imgUrl = validImages.length > 0 ? validImages[imgIndex % validImages.length] : null;

              return (
                <motion.div
                  key={imgIndex}
                  className="absolute left-1/2 top-0"
                  initial={false}
                  animate={{
                    x: `calc(-50% + ${xPos}px)`,
                    y: yPos,
                    rotate: rot,
                    scale: isActive ? scale * 1.03 : scale,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 120,
                    damping: 16,
                    delay: dist * 0.05,
                  }}
                  style={{ zIndex }}
                >
                  <div
                    className="h-[146px] w-[92px] overflow-hidden rounded-xl border border-white/10 shadow-lg flex items-center justify-center"
                    style={{
                      background: imgUrl ? "#111" : `linear-gradient(145deg, rgba(167,139,250,${0.25 - dist * 0.05}), rgba(34,211,238,${0.18 - dist * 0.04}))`,
                      filter: `brightness(${isActive ? Math.min(1, brightness + 0.22) : brightness}) contrast(1.06) blur(${isActive ? 0 : blur}px)`,
                      transition: "filter 0.3s ease",
                    }}
                  >
                    {imgUrl ? (
                      <img src={imgUrl} alt="" className="h-full w-full object-cover" draggable={false} />
                    ) : (
                      <FallbackIcon className="w-7 h-7 text-white/50" />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </motion.div>

        {/* Front frosted panel — literal Folders UI */}
        <motion.div
          className="absolute bottom-0 left-0 right-0 z-10 rounded-2xl overflow-hidden"
          animate={{ rotateX: isActive ? -24 : 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 22, mass: 0.8 }}
          style={{
            background: "rgba(22, 22, 28, 0.82)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            transformStyle: "preserve-3d",
            transformOrigin: "center bottom",
          }}
        >
          <div className="relative py-3.5 px-4 flex items-start justify-between gap-2">
            <h3 className="font-bold text-white/80 text-sm sm:text-base leading-snug line-clamp-2 min-h-[2.5rem] transition-colors duration-300 group-hover:text-white flex-1 min-w-0">
              {title}
            </h3>
            {badge && <div className="shrink-0">{badge}</div>}
          </div>
          <div className="relative h-[44px] border-t border-white/[0.06] flex items-center justify-between px-4">
            <div className="flex items-center gap-2 text-xs text-white/55 truncate">
              <span className="font-semibold text-white/80 tabular-nums">{count}</span>
              <span>{countLabel}</span>
              <span className="opacity-40">•</span>
              <span className="truncate">{subtitle}</span>
            </div>
            {(onRename || onDuplicate || onDelete) && (
              <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition"
                  aria-label="خيارات"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </motion.div>

        {/* Dropdown menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 6 }}
              onClick={(e) => e.stopPropagation()}
              onMouseLeave={() => {
                setMenuOpen(false);
                setIsHovered(false);
              }}
              className="absolute bottom-12 left-3 z-50 w-44 rounded-xl bg-[#16161c]/95 border border-white/15 backdrop-blur-xl shadow-2xl p-1.5 text-xs text-white"
            >
              {onRename && (
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); onRename(); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10 transition"
                >
                  <Pencil className="w-3.5 h-3.5" /> تعديل البيانات
                </button>
              )}
              {onDuplicate && (
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); onDuplicate(); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10 transition"
                >
                  <Copy className="w-3.5 h-3.5" /> تكرار القائمة
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); onDelete(); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-500/20 text-red-300 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> حذف
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function NewFolderSlot3D({
  title = "قائمة جديدة",
  subtitle = "اضغط للإنشاء",
  typingText = "اضغط للبدء...",
  onClick,
}: {
  title?: string;
  subtitle?: string;
  typingText?: string;
  onClick: () => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [displayed, setDisplayed] = useState("");

  useEffect(() => {
    if (!isHovered) {
      setDisplayed("");
      return;
    }
    let i = 0;
    const t = setInterval(() => {
      i++;
      setDisplayed(typingText.slice(0, i));
      if (i >= typingText.length) clearInterval(t);
    }, 55);
    return () => clearInterval(t);
  }, [isHovered, typingText]);

  return (
    <div
      className="group relative w-full max-w-[288px] mx-auto cursor-pointer select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
      style={{ perspective: "1200px" }}
    >
      <div
        className="absolute inset-x-0 top-10 z-20 flex justify-center px-4 pointer-events-none transition-opacity duration-300"
        style={{ opacity: isHovered ? 1 : 0 }}
      >
        <p className="text-xs text-white/60 font-mono">
          {displayed}
          <span className="inline-block w-[2px] h-3.5 bg-white/60 mr-0.5 align-middle animate-pulse" />
        </p>
      </div>
      <div
        className="relative z-0 rounded-2xl transition-all duration-500"
        style={{
          height: "212px",
          transformStyle: "preserve-3d",
          transformOrigin: "center bottom",
          transform: isHovered ? "rotateX(15deg)" : "rotateX(0deg)",
          background: "rgba(30, 30, 36, 0.55)",
          border: "1.5px dashed rgba(255, 255, 255, 0.18)",
        }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 z-10 rounded-2xl overflow-hidden transition-all duration-500"
        style={{
          background: "rgba(22, 22, 28, 0.72)",
          border: "1.5px dashed rgba(255, 255, 255, 0.18)",
          transformStyle: "preserve-3d",
          transformOrigin: "center bottom",
          transform: isHovered ? "rotateX(-24deg)" : "rotateX(0deg)",
        }}
      >
        <div className="py-3.5 px-4">
          <h3 className="font-bold text-white/70 text-sm sm:text-base min-h-[2.5rem] group-hover:text-white transition">
            + {title}
          </h3>
        </div>
        <div className="h-[44px] border-t border-dashed border-white/10 flex items-center px-4 text-xs text-white/45 group-hover:text-white/70 transition">
          {subtitle}
        </div>
      </div>
    </div>
  );
}
