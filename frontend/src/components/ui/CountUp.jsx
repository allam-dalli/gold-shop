import React, { useState, useEffect, useRef } from 'react';
import { motion, useInView } from 'framer-motion';

export default function CountUp({ end, duration = 1.5, delay = 0 }) {
  const [value, setValue] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });

  useEffect(() => {
    if (!isInView) return;
    
    const startTime = Date.now() + delay * 1000;
    let animationFrame;
    
    const animate = () => {
      const now = Date.now();
      if (now < startTime) {
        animationFrame = requestAnimationFrame(animate);
        return;
      }
      
      const elapsed = (now - startTime) / 1000;
      const progress = Math.min(elapsed / duration, 1);
      
      // easing: easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      
      setValue(Math.floor(eased * end));
      
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        setValue(end);
      }
    };
    
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [end, duration, delay, isInView]);

  return (
    <motion.span ref={ref} dir="ltr">
      {Number(value).toLocaleString('fa-IR')}
    </motion.span>
  );
}