import { useEffect, useRef } from 'react';
import mermaid from 'mermaid';

mermaid.initialize({ startOnLoad: false, theme: 'dark' });

export default function MermaidChart({ chart }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current || !chart) return;
    const id = `mermaid-${Math.random().toString(36).slice(2, 9)}`;
    mermaid.render(id, chart).then(({ svg }) => {
      if (ref.current) ref.current.innerHTML = svg;
    }).catch(() => {
      if (ref.current) ref.current.textContent = chart;
    });
  }, [chart]);

  return <div ref={ref} className="my-3 overflow-x-auto flex justify-center" />;
}