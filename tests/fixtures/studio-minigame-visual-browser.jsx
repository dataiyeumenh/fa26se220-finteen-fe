import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import MinigameDialog from '/src/features/studio/MinigameDialog.jsx';
import { createGame } from '/src/features/studio/gameAuthoring.js';
import '/src/index.css';
import '/src/features/studio/studio-pages.css';
import '/src/features/studio/editor-canvas.css';

function Fixture() {
  const [game, setGame] = useState(null), [answers, setAnswers] = useState(undefined);
  const serial = useRef(0);
  window.minigameVisualQA = {
    mount: (kind, preset, personalAnswers) => { serial.current++; setAnswers(personalAnswers); setGame(createGame(kind, 'QA_GAME', preset)); },
    saved: window.minigameVisualQA?.saved,
  };
  return game ? <MinigameDialog key={`${game.kind}-${serial.current}`} game={game} initialTab="visual" personalAnswers={answers}
    onSave={value => { window.minigameVisualQA.saved = value; setGame(null); }} onClose={() => setGame(null)}
    onPickImage={apply => apply('/images/qa-replacement.webp')} /> : <p>Choose a game</p>;
}
createRoot(document.getElementById('root')).render(<Fixture />);
