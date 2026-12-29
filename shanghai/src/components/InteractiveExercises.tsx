import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, Sparkles } from 'lucide-react';

export interface PairItem {
  left: string;
  right: string;
  emoji?: string;
}

export interface BinItem {
  id: string;
  label: string;
  emoji?: string;
}

export interface CardAssignmentItem {
  text: string;
  emoji?: string;
  binId: string;
}

export interface MatchPairsGameProps {
  pairs: PairItem[];
  onComplete: (isFirstTryPerfect: boolean) => void;
  disabled?: boolean;
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const result = arr.slice();
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = result.length - 1; i > 0; i -= 1) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = Math.abs(h) % (i + 1);
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  // Ensure shuffled order differs if possible
  if (result.length > 1 && result.every((v, idx) => v === arr[idx])) {
    const first = result.shift()!;
    result.push(first);
  }
  return result;
}

export const MatchPairsGame: React.FC<MatchPairsGameProps> = ({
  pairs,
  onComplete,
  disabled = false,
}) => {
  const seed = useMemo(() => pairs.map((p) => `${p.left}:${p.right}`).join('|'), [pairs]);

  const rightOptions = useMemo(
    () => deterministicShuffle(pairs.map((p, idx) => ({ idx, text: p.right })), seed),
    [pairs, seed]
  );

  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [selectedRight, setSelectedRight] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [errorPair, setErrorPair] = useState<{ left?: number; right?: number } | null>(null);
  const [hadMistake, setHadMistake] = useState(false);
  const [finished, setFinished] = useState(false);

  const triggerCheck = (leftIdx: number, rightIdx: number) => {
    if (leftIdx === rightIdx) {
      const next = [...matched, leftIdx];
      setMatched(next);
      setSelectedLeft(null);
      setSelectedRight(null);
      setErrorPair(null);
      if (next.length === pairs.length && !finished) {
        setFinished(true);
        onComplete(!hadMistake);
      }
    } else {
      setHadMistake(true);
      setErrorPair({ left: leftIdx, right: rightIdx });
      window.setTimeout(() => {
        setErrorPair(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 420);
    }
  };

  const handleSelectLeft = (idx: number) => {
    if (disabled || finished || matched.includes(idx)) return;
    setSelectedLeft(idx);
    if (selectedRight !== null) {
      triggerCheck(idx, selectedRight);
    }
  };

  const handleSelectRight = (idx: number) => {
    if (disabled || finished || matched.includes(idx)) return;
    setSelectedRight(idx);
    if (selectedLeft !== null) {
      triggerCheck(selectedLeft, idx);
    }
  };

  return (
    <div className="game-match" data-no-swipe="true">
      <div className="game-hint-bar">
        <span>先点左边一张，再点右边对应的卡片配对</span>
        <span className="pill pill-done">
          已配对 {matched.length} / {pairs.length}
        </span>
      </div>

      <div className="match-columns">
        <div className="match-col">
          {pairs.map((p, idx) => {
            const isMatched = matched.includes(idx);
            const isSelected = selectedLeft === idx;
            const isWrong = errorPair?.left === idx;
            return (
              <button
                key={`L-${idx}`}
                type="button"
                className={`match-card ${isMatched ? 'is-matched' : ''} ${isSelected ? 'is-selected' : ''} ${isWrong ? 'is-wrong' : ''}`}
                onClick={() => handleSelectLeft(idx)}
                disabled={disabled || isMatched}
              >
                {p.emoji && <span className="match-emoji">{p.emoji}</span>}
                <span className="match-text">{p.left}</span>
                {isMatched && <Check size={18} className="match-check" strokeWidth={3} />}
              </button>
            );
          })}
        </div>

        <div className="match-col">
          {rightOptions.map((item) => {
            const isMatched = matched.includes(item.idx);
            const isSelected = selectedRight === item.idx;
            const isWrong = errorPair?.right === item.idx;
            return (
              <button
                key={`R-${item.idx}`}
                type="button"
                className={`match-card ${isMatched ? 'is-matched' : ''} ${isSelected ? 'is-selected' : ''} ${isWrong ? 'is-wrong' : ''}`}
                onClick={() => handleSelectRight(item.idx)}
                disabled={disabled || isMatched}
              >
                <span className="match-text">{item.text}</span>
                {isMatched && <Check size={18} className="match-check" strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </div>

      {finished && (
        <div className="game-complete-banner">
          <Sparkles size={18} />
          <span>{hadMistake ? '全部配对成功！真棒，下次可以一次全对哦～' : '一次全部配对成功！太厉害啦！'}</span>
        </div>
      )}
    </div>
  );
};

export interface OrderSequenceGameProps {
  items: string[];
  correctOrder: string[];
  onSubmit: (isCorrect: boolean) => void;
  disabled?: boolean;
}

export const OrderSequenceGame: React.FC<OrderSequenceGameProps> = ({
  items,
  correctOrder,
  onSubmit,
  disabled = false,
}) => {
  const pool = useMemo(
    () =>
      deterministicShuffle(
        items.map((text, id) => ({ id, text })),
        items.join('|')
      ),
    [items]
  );

  const [chosenIds, setChosenIds] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const handlePick = (id: number) => {
    if (disabled || status === 'correct' || chosenIds.includes(id)) return;
    setStatus('idle');
    setChosenIds((prev) => [...prev, id]);
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (disabled || status === 'correct') return;
    setStatus('idle');
    setChosenIds((prev) => prev.filter((_, idx) => idx !== slotIdx));
  };

  const handleReset = () => {
    if (disabled || status === 'correct') return;
    setChosenIds([]);
    setStatus('idle');
  };

  const handleCheck = () => {
    if (disabled || chosenIds.length !== correctOrder.length) return;
    const chosenTexts = chosenIds.map((id) => pool.find((p) => p.id === id)?.text ?? '');
    const isCorrect =
      chosenTexts.length === correctOrder.length &&
      chosenTexts.every((text, i) => text === correctOrder[i]);
    setStatus(isCorrect ? 'correct' : 'wrong');
    onSubmit(isCorrect);
  };

  const isFull = chosenIds.length === correctOrder.length;

  return (
    <div className="game-order" data-no-swipe="true">
      <div className="game-hint-bar">
        <span>按顺序点击下方卡片填入编号槽（点槽位可退回）</span>
        <button
          type="button"
          className="btn-3d btn-ghost btn-3d-sm"
          onClick={handleReset}
          disabled={disabled || chosenIds.length === 0 || status === 'correct'}
        >
          <RotateCcw size={14} />
          <span>重排</span>
        </button>
      </div>

      <div className={`order-slots ${status === 'wrong' ? 'is-wrong' : ''} ${status === 'correct' ? 'is-correct' : ''}`}>
        {correctOrder.map((_, idx) => {
          const cid = chosenIds[idx];
          const item = cid !== undefined ? pool.find((p) => p.id === cid) : null;
          return (
            <button
              key={`slot-${idx}`}
              type="button"
              className={`order-slot ${item ? 'is-filled' : ''}`}
              onClick={() => item && handleRemoveSlot(idx)}
              disabled={disabled || !item || status === 'correct'}
            >
              <span className="order-slot-num">{idx + 1}</span>
              <span className="order-slot-text">{item ? item.text : '点下方填入'}</span>
            </button>
          );
        })}
      </div>

      <div className="order-pool">
        {pool.map((item) => {
          const used = chosenIds.includes(item.id);
          return (
            <button
              key={`pool-${item.id}`}
              type="button"
              className={`order-chip ${used ? 'is-used' : ''}`}
              onClick={() => handlePick(item.id)}
              disabled={disabled || used || status === 'correct'}
            >
              {item.text}
            </button>
          );
        })}
      </div>

      <div className="order-actions">
        <button
          type="button"
          className="btn-3d btn-primary btn-3d-lg"
          onClick={handleCheck}
          disabled={disabled || !isFull || status === 'correct'}
        >
          <Check size={20} strokeWidth={2.8} />
          <span>{status === 'correct' ? '顺序完全正确！' : '检查顺序'}</span>
        </button>
      </div>
    </div>
  );
};

export interface ClassifyBinsGameProps {
  bins: BinItem[];
  cardAssignments: CardAssignmentItem[];
  onComplete: (isFirstTryPerfect: boolean) => void;
  disabled?: boolean;
}

export const ClassifyBinsGame: React.FC<ClassifyBinsGameProps> = ({
  bins,
  cardAssignments,
  onComplete,
  disabled = false,
}) => {
  const [cursor, setCursor] = useState(0);
  const [placedMap, setPlacedMap] = useState<Record<string, string[]>>({});
  const [wrongBinId, setWrongBinId] = useState<string | null>(null);
  const [flashBinId, setFlashBinId] = useState<string | null>(null);
  const [hadMistake, setHadMistake] = useState(false);
  const [finished, setFinished] = useState(false);

  const currentCard = cardAssignments[cursor];

  const handleDropIntoBin = (binId: string) => {
    if (disabled || finished || !currentCard) return;

    if (currentCard.binId === binId) {
      setPlacedMap((prev) => ({
        ...prev,
        [binId]: [...(prev[binId] ?? []), currentCard.emoji ? `${currentCard.emoji} ${currentCard.text}` : currentCard.text],
      }));
      setFlashBinId(binId);
      setWrongBinId(null);
      window.setTimeout(() => setFlashBinId(null), 350);

      const nextCursor = cursor + 1;
      setCursor(nextCursor);
      if (nextCursor >= cardAssignments.length) {
        setFinished(true);
        onComplete(!hadMistake);
      }
    } else {
      setHadMistake(true);
      setWrongBinId(binId);
      window.setTimeout(() => setWrongBinId(null), 420);
    }
  };

  return (
    <div className="game-classify" data-no-swipe="true">
      <div className="game-hint-bar">
        <span>看上方卡片，点击下面正确的分类桶投进去</span>
        <span className="pill pill-done">
          {Math.min(cursor, cardAssignments.length)} / {cardAssignments.length}
        </span>
      </div>

      {!finished && currentCard ? (
        <div className="classify-active-card">
          {currentCard.emoji && <span className="classify-card-emoji">{currentCard.emoji}</span>}
          <span className="classify-card-text">{currentCard.text}</span>
        </div>
      ) : (
        <div className="game-complete-banner">
          <Sparkles size={18} />
          <span>{hadMistake ? '全部投递完成！记得再看看容易混淆的卡片哦～' : '全部一次分对！分类小达人！'}</span>
        </div>
      )}

      <div
        className="classify-bins-grid"
        style={{ gridTemplateColumns: `repeat(${Math.max(2, Math.min(bins.length, 3))}, minmax(0, 1fr))` }}
      >
        {bins.map((bin) => {
          const items = placedMap[bin.id] ?? [];
          const isFlash = flashBinId === bin.id;
          const isWrong = wrongBinId === bin.id;
          return (
            <button
              key={bin.id}
              type="button"
              className={`classify-bin ${isFlash ? 'is-correct' : ''} ${isWrong ? 'is-wrong' : ''}`}
              onClick={() => handleDropIntoBin(bin.id)}
              disabled={disabled || finished}
            >
              <div className="classify-bin-head">
                {bin.emoji && <span className="classify-bin-emoji">{bin.emoji}</span>}
                <span className="classify-bin-label">{bin.label}</span>
              </div>
              <div className="classify-bin-items">
                {items.length === 0 ? (
                  <span className="classify-bin-placeholder">点这里投递</span>
                ) : (
                  items.map((txt, idx) => (
                    <span key={idx} className="classify-dropped-tag">
                      {txt}
                    </span>
                  ))
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
