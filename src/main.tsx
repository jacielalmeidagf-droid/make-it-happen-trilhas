import { createRoot } from 'react-dom/client';
import MakeItHappen from './MakeItHappen';
import './style.css';

const raiz = document.getElementById('exercicio');
if (raiz) createRoot(raiz).render(<MakeItHappen />);
