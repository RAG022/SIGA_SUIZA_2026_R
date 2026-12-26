import { useState, useEffect, useRef } from 'react';
import { API_BASE } from '../../core/api/client';

export function ProtectedImage({ src, alt = '', className, fallback = null, lazy = false }) {
  const [objectUrlState, setObjectUrlState] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);
  const [visible, setVisible] = useState(
    () => !lazy || typeof IntersectionObserver === 'undefined'
  );
  const holderRef = useRef(null);

  const objectUrl = objectUrlState?.src === src ? objectUrlState.url : null;
  const failed = failedSrc === src;

  useEffect(() => {
    if (!lazy || visible) return;
    const node = holderRef.current;
    if (!node) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some(e => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [lazy, visible]);

  useEffect(() => {
    if (!src || !visible) return;
    let cancelled = false;

    fetch(`${API_BASE}${src}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('No disponible');
        return res.blob();
      })
      .then(blob => {
        if (cancelled) return;
        setFailedSrc(null);
        setObjectUrlState({ src, url: URL.createObjectURL(blob) });
      })
      .catch(() => {
        if (!cancelled) setFailedSrc(src);
      });

    return () => {
      cancelled = true;
    };
  }, [src, visible]);

  const activeBlobUrl = objectUrlState?.url || null;
  useEffect(() => {
    return () => {
      if (activeBlobUrl) URL.revokeObjectURL(activeBlobUrl);
    };
  }, [activeBlobUrl]);

  const ready = src && !failed && objectUrl;
  const content = ready
    ? <img
        src={objectUrl}
        alt={alt}
        className={lazy ? 'w-full h-full object-cover' : className}
      />
    : fallback;

  if (!lazy) return content;

  return (
    <span ref={holderRef} className={`block ${className}`}>
      {content}
    </span>
  );
}
