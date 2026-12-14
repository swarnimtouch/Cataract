import { useState, type PointerEvent, type ReactNode } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type HTMLMotionProps,
} from 'framer-motion';

/**
 * A button that tilts in 3D towards the mouse, lifts, and catches a soft glare.
 * Mouse only (touch taps are left alone) and off for reduced-motion users.
 */
export function TiltCard({
  children,
  className = '',
  maxTilt = 8,
  ...rest
}: HTMLMotionProps<'button'> & { children: ReactNode; maxTilt?: number }) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState(false);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 260, damping: 22, mass: 0.6 };
  const rotateY = useSpring(useTransform(px, [0, 1], [-maxTilt, maxTilt]), spring);
  const rotateX = useSpring(useTransform(py, [0, 1], [maxTilt, -maxTilt]), spring);
  const gx = useTransform(px, (v) => `${v * 100}%`);
  const gy = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(255 255 255 / 0.5), transparent 55%)`;

  const active = (e: PointerEvent) => !reduce && e.pointerType === 'mouse';
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!active(e)) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const reset = () => {
    px.set(0.5);
    py.set(0.5);
    setHover(false);
  };

  return (
    <motion.button
      {...rest}
      onPointerEnter={(e) => active(e) && setHover(true)}
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={{ rotateX, rotateY, transformPerspective: 900, transformStyle: 'preserve-3d' }}
      animate={{ scale: hover ? 1.025 : 1, y: hover ? -3 : 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className={`relative transition-shadow duration-300 ${
        hover ? 'shadow-[0_22px_40px_-18px_rgb(11_42_51/0.45)]' : ''
      } ${className}`}
    >
      {children}
      {/* light glare that follows the pointer */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{ background: glare }}
        initial={false}
        animate={{ opacity: hover ? 1 : 0 }}
        transition={{ duration: 0.25 }}
      />
    </motion.button>
  );
}
