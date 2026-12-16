"use client";

import { useRef } from "react";
import { animate, motion, useMotionValue, useTransform, type Transition } from "framer-motion";
import CardFace from "./CardFace";
import FrostOverlay from "./FrostOverlay";
import { useMotionCfg } from "@/lib/motion";
import { playSfx } from "@/lib/sound";
import { useSlate } from "@/lib/store";
import type { Card } from "@/lib/types";

export interface CardStackProps {
  cards: Card[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onCopy: (text: string, label: string) => void;
}

interface StackCardProps {
  card: Card;
  offset: number;
  index: number;
  count: number;
  spring: Transition;
  drifting: boolean;
  onSelect: (index: number) => void;
  onCopy: (text: string, label: string) => void;
}

/**
 * One stack slot. Owns its x MotionValue so drag, spring-return and the
 * swipe-out never fight: dragConstraints are disabled and every release is
 * resolved imperatively.
 */
function StackCard({ card, offset, index, count, spring, drifting, onSelect, onCopy }: StackCardProps) {
  const isTop = offset === 0;
  const x = useMotionValue(0);
  const rotate = useTransform(x, (v) => v / 22);
  const dragged = useRef(false);
  const flying = useRef(false);
  const setCardDetails = useSlate((s) => s.setCardDetails);

  return (
    <motion.div
      className="absolute inset-x-0 top-[32px] cursor-grab active:cursor-grabbing"
      style={{ zIndex: 30 - offset * 10, x, rotate }}
      initial={false}
      animate={isTop ? { y: 0, scale: 1 } : { y: -12 * offset, scale: 1 - 0.05 * offset }}
      transition={spring}
      drag={isTop ? "x" : false}
      dragConstraints={false}
      dragElastic={1}
      dragMomentum={false}
      onDragStart={isTop ? () => { dragged.current = true; } : undefined}
      onDragEnd={
        isTop
          ? (_e, info) => {
              if (flying.current) return;
              if (Math.abs(info.offset.x) > 70 || Math.abs(info.velocity.x) > 550) {
                flying.current = true;
                playSfx("whoosh");
                void animate(x, info.offset.x > 0 ? 640 : -640, { duration: 0.24, ease: "easeIn" }).then(() => {
                  x.set(0);
                  flying.current = false;
                  onSelect((index + 1) % count);
                });
              } else {
                void animate(x, 0, spring);
              }
            }
          : undefined
      }
      onTap={
        isTop
          ? () => {
              if (dragged.current) {
                dragged.current = false;
                return;
              }
              playSfx("tick");
              setCardDetails(card.id, !card.showDetails);
            }
          : () => {
              playSfx("tick");
              onSelect(index);
            }
      }
    >
      <CardFace card={card} flipped={card.showDetails} onCopy={onCopy} />
      {card.frozen && <FrostOverlay drifting={drifting} />}
    </motion.div>
  );
}

/**
 * Vertically stacked 3-card carousel — behind cards peek above
 * (translateY(-12px·offset), scale(1-0.05·offset)); horizontal swipe promotes.
 */
export default function CardStack({ cards, activeIndex, onSelect, onCopy }: CardStackProps) {
  const cfg = useMotionCfg();
  const n = cards.length;
  if (n === 0) return null;
  const clamped = Math.min(activeIndex, n - 1);

  return (
    <div className="relative h-[248px] select-none [touch-action:pan-y]">
      {cards.map((card, i) => (
        <StackCard
          key={card.id}
          card={card}
          index={i}
          offset={(i - clamped + n) % n}
          count={n}
          spring={cfg.spring}
          drifting={cfg.enabled}
          onSelect={onSelect}
          onCopy={onCopy}
        />
      ))}
    </div>
  );
}
