import { lazy } from 'react';

export const LazyRenderPredictor = lazy(() =>
  import('../RenderPredictor').then(m => ({ default: m.RenderPredictor }))
);
