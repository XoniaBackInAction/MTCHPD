import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Geschikt from './Geschikt';
import './style.css';

const root = document.getElementById('root');
if (!root) throw new Error('Het element #root ontbreekt in geschikt.html');

createRoot(root).render(
  <StrictMode>
    <Geschikt />
  </StrictMode>,
);
