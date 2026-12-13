import {useId, useRef} from 'react';
import {clickSound} from './audio';
import GameButton from './game-button.component';
import './modal.css';
import {useModal} from './useModal';

interface IProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** For something that can't be undone, like deleting a save. */
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Asks the player to confirm a step. Focus starts on Cancel, so Enter alone never confirms by accident,
 * and Esc, a right click or a click outside it all cancel.
 */
export default function ConfirmDialog({title, message, confirmLabel, cancelLabel = 'Cancel', danger, onConfirm, onCancel}: IProps) {
  const ref = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  useModal(ref, {onClose: onCancel, initialFocus: cancel});
  return (
    // clicking outside the dialog is Cancel
    <div className='modal-scrim' onClick={(e) => { if (e.target === e.currentTarget) { onCancel(); } }}>
      <div ref={ref} className='modal-panel' role='alertdialog' aria-modal aria-labelledby={titleId}>
        <h2 id={titleId}>{title}</h2>
        <p>{message}</p>
        <div className='modal-actions'>
          <GameButton ref={cancel} onClick={() => { clickSound(); onCancel(); }}>{cancelLabel}</GameButton>
          <GameButton variant={danger ? 'danger' : 'primary'} onClick={() => { clickSound(); onConfirm(); }}>{confirmLabel}</GameButton>
        </div>
      </div>
    </div>
  );
}
