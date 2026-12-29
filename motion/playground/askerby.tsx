import { createRoot } from 'react-dom/client';
import '@fontsource-variable/hanken-grotesk';
import { AskerbyDemo } from '../demos/askerby-demos';
import './askerby.css';

createRoot(document.getElementById('root')!).render(<AskerbyDemo />);
