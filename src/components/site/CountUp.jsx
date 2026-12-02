import { useEffect, useRef, useState } from "react";

/** رقم يعدّ تصاعدياً عند ظهوره — بلا مكتبة حركة، ويعرض القيمة النهائية عند تقليل الحركة. */
export default function CountUp({ value, duration = 900, className }) {
  const target = Number(value) || 0;
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  const [display, setDisplay] = useState(0);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    setReduce(Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches));
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduce || !inView) return undefined;
    let frame = 0;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      setDisplay(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduce, target, duration]);

  const shown = reduce ? target : inView ? display : 0;

  return (
    <span ref={ref} className={className}>
      {shown}
    </span>
  );
}