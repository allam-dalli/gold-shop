import { LazyMotion, domAnimation } from 'framer-motion';

export default function MotionBoundary({ children }) {
  return <LazyMotion features={domAnimation}>{children}</LazyMotion>;
}
