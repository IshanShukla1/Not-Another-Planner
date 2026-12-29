import type { Transition, Variants } from 'motion/react';

/**
 * Centralized expressive motion language for NOT ANOTHER PLANNER v1.3.1.
 * All motion uses GPU-composited transforms and opacity, and respects
 * `<MotionConfig reducedMotion="user">` at the application root.
 */

export const NAP_EASE_EXPRESSIVE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const NAP_SPRING: Transition = {
  type: 'spring',
  stiffness: 430,
  damping: 26,
  mass: 0.82,
};

export const NAP_SPRING_BOUNCY: Transition = {
  type: 'spring',
  stiffness: 480,
  damping: 22,
  mass: 0.72,
};

export const NAP_SPRING_SOFT: Transition = {
  type: 'spring',
  stiffness: 270,
  damping: 25,
  mass: 0.9,
};

export const NAP_PAGE_VARIANTS: Variants = {
  initial: { opacity: 0, y: 14, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.28,
      ease: NAP_EASE_EXPRESSIVE,
    },
  },
  exit: {
    opacity: 0,
    y: -10,
    scale: 0.99,
    transition: {
      duration: 0.16,
      ease: 'easeIn',
    },
  },
};

export const NAP_STAGGER_CONTAINER: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.02,
    },
  },
};

export const NAP_CARD_ITEM: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.975 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 340,
      damping: 26,
      mass: 0.85,
    },
  },
};

export const NAP_TOAST_VARIANTS: Variants = {
  initial: { opacity: 0, y: 20, scale: 0.92 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: NAP_SPRING_BOUNCY,
  },
  exit: {
    opacity: 0,
    y: 12,
    scale: 0.94,
    transition: { duration: 0.15, ease: 'easeIn' },
  },
};
