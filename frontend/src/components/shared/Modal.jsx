import PropTypes from 'prop-types';
import Button from './Button.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

/**
 * Renders a lightweight modal dialog.
 * @param {object} props Component props.
 * @returns {JSX.Element | null}
 */
function Modal({ children, isOpen, onClose, title, onConfirm, confirmLabel }) {
  const { t } = useLanguage();

  if (!isOpen) {
    return null;
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="wise-modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h3 id="wise-modal-title">{title}</h3>
          <button type="button" className="icon-button" onClick={onClose} aria-label={t('ui.closeDialog')}>x</button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose}>{t('ui.cancel')}</Button>
          <Button onClick={onConfirm}>{confirmLabel || t('ui.confirm')}</Button>
        </div>
      </div>
    </div>
  );
}

Modal.propTypes = {
  children: PropTypes.node.isRequired,
  confirmLabel: PropTypes.string,
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  title: PropTypes.string.isRequired,
};

export default Modal;
