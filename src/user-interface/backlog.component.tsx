import {useEffect, useRef} from 'react';
import {IBacklogEntry} from '../engine/save/SaveFormat';
import {clickSound} from './audio';
import './backlog.component.css';
import GameButton from './game-button.component';
import Icon from './icon.component';
import './modal.css';
import {useModal} from './useModal';
import {tip} from './tooltip';

/** The history: every line so far this session (and the last ones from a loaded save), newest at the bottom. */
export default function Backlog({entries, onClose}: {entries: readonly IBacklogEntry[], onClose: () => void}) {
  const ref = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  useModal(ref, {onClose});
  useEffect(() => {
    if (list.current) { list.current.scrollTop = list.current.scrollHeight; }
  }, []);
  return (
    <div ref={ref} className='modal-screen backlog' role='dialog' aria-modal aria-label='History'>
      <div className='modal-screen-header'>
        <GameButton variant='icon' aria-label='Close' {...tip('Close')} onClick={() => { clickSound(); onClose(); }}>
          <Icon name='back'/>
        </GameButton>
        <h2>History</h2>
      </div>
      {/* the list scrolls with the keyboard too, so it takes focus */}
      <ol ref={list} className='modal-screen-body backlog-list' tabIndex={0} aria-label='Lines so far'>
        {entries.length === 0 && <li className='backlog-empty'>Nothing yet.</li>}
        {entries.map((entry, i) => (
          <li key={i} className={entry.choice ? 'backlog-choice' : undefined}>
            {entry.speaker && <div className='backlog-speaker'>{entry.speaker}</div>}
            <div className='backlog-text'>{entry.choice ? `> ${entry.text}` : entry.text}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}
