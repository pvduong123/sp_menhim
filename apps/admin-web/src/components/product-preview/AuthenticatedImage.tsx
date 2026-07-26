'use client';

import { useEffect, useState } from 'react';
import { apiBlob } from '../../lib/api';

export function AuthenticatedImage({ path, alt }: { path?: string; alt: string }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (!path) return;
    let objectUrl = '';
    apiBlob(path).then((blob) => {
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch(() => setUrl(''));
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  return url ? <img src={url} alt={alt} /> : <div className="preview-image-placeholder">Ảnh final chưa sẵn sàng</div>;
}
