import React, { useEffect, useMemo, useRef, useState } from 'react';

const SYMBOLS = ['🌙', '⚡', '🎧', '🚀', '🍀', '🎯', '🌊', '🔥', '💎', '🧩', '🎲', '☕', '🌻', '🎨', '🛸', '🏆', '🍒', '🪐'];

const DIFFICULTIES = {
  easy: { label: 'Easy', pairs: 6, columns: 4 },
  medium: { label: 'Medium', pairs: 8, columns: 4 },
  hard: { label: 'Hard', pairs: 12, columns: 6 },
};

const BEST_SCORE_KEY = 'memory-match-best-scores';

function shuffleCards(difficulty) {
  const selectedSymbols = SYMBOLS.slice(0, DIFFICULTIES[difficulty].pairs);
  return [...selectedSymbols, ...selectedSymbols]
    .map((symbol, index) => ({
      id: `${symbol}-${index}-${crypto.randomUUID()}`,
      symbol,
      isMatched: false,
    }))
    .sort(() => Math.random() - 0.5);
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

function readBestScores() {
  try {
    return JSON.parse(localStorage.getItem(BEST_SCORE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function isBetterScore(next, current) {
  if (!current) return true;
  if (next.moves !== current.moves) return next.moves < current.moves;
  return next.time < current.time;
}

function App() {
  const pendingFlipTimeout = useRef();
  const [difficulty, setDifficulty] = useState('medium');
  const [cards, setCards] = useState(() => shuffleCards('medium'));
  const [flippedIds, setFlippedIds] = useState([]);
  const [moves, setMoves] = useState(0);
  const [time, setTime] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [bestScores, setBestScores] = useState(readBestScores);

  const matchedCount = useMemo(() => cards.filter((card) => card.isMatched).length, [cards]);
  const hasWon = matchedCount === cards.length;
  const currentBest = bestScores[difficulty];

  useEffect(() => {
    if (!hasStarted || hasWon) return undefined;
    const interval = window.setInterval(() => {
      setTime((currentTime) => currentTime + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hasStarted, hasWon]);

  useEffect(() => {
    return () => window.clearTimeout(pendingFlipTimeout.current);
  }, []);

  useEffect(() => {
    if (!hasWon || moves === 0) return;

    const finalScore = { moves, time };
    setBestScores((scores) => {
      if (!isBetterScore(finalScore, scores[difficulty])) return scores;
      const nextScores = { ...scores, [difficulty]: finalScore };
      localStorage.setItem(BEST_SCORE_KEY, JSON.stringify(nextScores));
      return nextScores;
    });
  }, [difficulty, hasWon, moves, time]);

  function startNewGame(nextDifficulty = difficulty) {
    window.clearTimeout(pendingFlipTimeout.current);
    setDifficulty(nextDifficulty);
    setCards(shuffleCards(nextDifficulty));
    setFlippedIds([]);
    setMoves(0);
    setTime(0);
    setHasStarted(false);
    setIsLocked(false);
  }

  function handleCardClick(card) {
    const isAlreadyFlipped = flippedIds.includes(card.id);
    if (isLocked || card.isMatched || isAlreadyFlipped || hasWon) return;

    if (!hasStarted) setHasStarted(true);

    const nextFlippedIds = [...flippedIds, card.id];
    setFlippedIds(nextFlippedIds);

    if (nextFlippedIds.length !== 2) return;

    setMoves((currentMoves) => currentMoves + 1);
    setIsLocked(true);

    const [firstCard, secondCard] = nextFlippedIds.map((id) => cards.find((item) => item.id === id));

    if (firstCard.symbol === secondCard.symbol) {
      pendingFlipTimeout.current = window.setTimeout(() => {
        setCards((currentCards) =>
          currentCards.map((item) =>
            item.symbol === firstCard.symbol ? { ...item, isMatched: true } : item,
          ),
        );
        setFlippedIds([]);
        setIsLocked(false);
      }, 420);
      return;
    }

    pendingFlipTimeout.current = window.setTimeout(() => {
      setFlippedIds([]);
      setIsLocked(false);
    }, 900);
  }

  return (
    <main className="app-shell">
      <section className="game-panel" aria-label="Memory card matching game">
        <div className="top-bar">
          <div>
            <p className="eyebrow">React memory game</p>
            <h1>Memory Match</h1>
          </div>
          <button className="restart-button" type="button" onClick={() => startNewGame()}>
            Restart Game
          </button>
        </div>

        <div className="stats-grid" aria-label="Game statistics">
          <div className="stat-box">
            <span>Moves</span>
            <strong>{moves}</strong>
          </div>
          <div className="stat-box">
            <span>Timer</span>
            <strong>{formatTime(time)}</strong>
          </div>
          <div className="stat-box">
            <span>Pairs</span>
            <strong>
              {matchedCount / 2}/{cards.length / 2}
            </strong>
          </div>
          <div className="stat-box">
            <span>Best</span>
            <strong>{currentBest ? `${currentBest.moves} / ${formatTime(currentBest.time)}` : 'New'}</strong>
          </div>
        </div>

        <div className="difficulty-tabs" role="tablist" aria-label="Difficulty levels">
          {Object.entries(DIFFICULTIES).map(([key, level]) => (
            <button
              key={key}
              className={difficulty === key ? 'active' : ''}
              type="button"
              role="tab"
              aria-selected={difficulty === key}
              onClick={() => startNewGame(key)}
            >
              {level.label}
            </button>
          ))}
        </div>

        <div
          className="card-grid"
          style={{ '--columns': DIFFICULTIES[difficulty].columns }}
          aria-label={`${DIFFICULTIES[difficulty].pairs * 2} shuffled memory cards`}
        >
          {cards.map((card) => {
            const isVisible = card.isMatched || flippedIds.includes(card.id);
            return (
              <button
                key={card.id}
                className={`memory-card ${isVisible ? 'is-visible' : ''} ${card.isMatched ? 'is-matched' : ''}`}
                type="button"
                aria-label={isVisible ? `Card showing ${card.symbol}` : 'Hidden card'}
                aria-pressed={isVisible}
                onClick={() => handleCardClick(card)}
              >
                <span className="card-inner">
                  <span className="card-face card-back" aria-hidden="true">
                    ?
                  </span>
                  <span className="card-face card-front" aria-hidden="true">
                    {card.symbol}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {hasWon && (
        <section className="win-overlay" role="dialog" aria-modal="true" aria-labelledby="win-title">
          <div className="win-card">
            <p className="eyebrow">All pairs matched</p>
            <h2 id="win-title">Congratulations! You Won</h2>
            <div className="final-score">
              <span>Final time</span>
              <strong>{formatTime(time)}</strong>
              <span>Total moves</span>
              <strong>{moves}</strong>
            </div>
            <button className="restart-button" type="button" onClick={() => startNewGame()}>
              Restart Game
            </button>
          </div>
        </section>
      )}
    </main>
  );
}

export default App;
