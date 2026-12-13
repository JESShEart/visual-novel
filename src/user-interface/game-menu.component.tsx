import {useRef} from 'react';
import {clickSound} from './audio';
import GameButton from './game-button.component';
import './modal.css';
import {useModal} from './useModal';

export type GameMenuAction = 'resume' | 'save' | 'load' | 'history' | 'options' | 'title';

/** The in-game menu, on Esc, M or the quick menu's Menu button. Esc, M, a right click or a click outside it close it. */
export default function GameMenu({onPick}: {onPick: (action: GameMenuAction) => void}) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, {onClose: () => onPick('resume')});
  const item = (action: GameMenuAction, label: string, variant: 'primary' | 'standard' = 'standard') => (
    <GameButton variant={variant} size='large' onClick={() => { clickSound(); onPick(action); }}>{label}</GameButton>
  );
  return (
    // clicking outside the menu resumes
    <div className='modal-scrim' onClick={(e) => { if (e.target === e.currentTarget) { onPick('resume'); } }}>
      <div ref={ref} className='modal-panel game-menu' role='dialog' aria-modal aria-label='Menu'>
        <h2>Menu</h2>
        <div className='game-menu-items'>
          {item('resume', 'Resume', 'primary')}
          {item('save', 'Save')}
          {item('load', 'Load')}
          {item('history', 'History')}
          {item('options', 'Options')}
          {item('title', 'Return to title')}
        </div>
      </div>
    </div>
  );
}
