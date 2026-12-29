import { createRoot } from 'react-dom/client';
import '@fontsource-variable/instrument-sans';
import { PlainrunDemo } from '../demos/plainrun-demos';
import './plainrun.css';

createRoot(document.getElementById('root')!).render(<PlainrunDemo />);
