import {useRef} from 'react';
import {clickSound} from './audio';
import GameButton from './game-button.component';
import Icon from './icon.component';
import './modal.css';
import {useModal} from './useModal';
import {tip} from './tooltip';

/** A stub for the genre's usual extras, so the title menu has its place ready. */
export default function Extras({onClose}: {onClose: () => void}) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, {onClose});
  return (
    <div ref={ref} className='modal-screen' role='dialog' aria-modal aria-label='Extras'>
      <div className='modal-screen-header'>
        <GameButton variant='icon' aria-label='Close' {...tip('Close')} onClick={() => { clickSound(); onClose(); }}>
          <Icon name='back'/>
        </GameButton>
        <h2>Extras</h2>
      </div>
      <div className='modal-screen-body'>
        <p>The gallery, music room and scene replay will live here once the story unlocks them.</p>
      </div>
    </div>
  );
}
