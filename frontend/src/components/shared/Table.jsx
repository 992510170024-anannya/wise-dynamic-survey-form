import PropTypes from 'prop-types';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

function getColumnClass(column) {
  const key = String(column.key || '').toLowerCase();
  const label = String(column.label || '').toLowerCase();
  const classes = [];

  if (key.includes('description') || key.includes('detail') || label.includes('description') || label.includes('details')) {
    classes.push('description-cell');
  }

  if (key.includes('status') || label.includes('status')) {
    classes.push('status-cell');
  }

  if (key === 'go' || key.includes('action') || label === 'open' || label === 'action') {
    classes.push('action-cell');
  }

  if (key.includes('id') || label.includes('id') || key.includes('version') || label.includes('version')) {
    classes.push('compact-cell');
  }

  return classes.join(' ');
}

function getCellTitle(value) {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  return undefined;
}

/**
 * Renders a reusable enterprise table from column definitions.
 * @param {object} props Component props.
 * @returns {JSX.Element}
 */
function Table({ className = '', columns, rows, emptyState, ariaLabel }) {
  const { t } = useLanguage();

  if (rows.length === 0) {
    return emptyState;
  }

  return (
    <div className={`table-card card ${className}`.trim()}>
      <div className="table-scroll-shell table-wrapper">
        <table className="data-table" aria-label={ariaLabel || t('ui.dataTable')}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={getColumnClass(column)} scope="col">{column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {columns.map((column) => {
                  const rawValue = row[column.key];
                  return (
                    <td key={column.key} className={getColumnClass(column)} title={getCellTitle(rawValue)}>
                      {column.render ? column.render(row) : rawValue}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

Table.propTypes = {
  ariaLabel: PropTypes.string,
  className: PropTypes.string,
  columns: PropTypes.arrayOf(PropTypes.shape({
    key: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    render: PropTypes.func,
  })).isRequired,
  emptyState: PropTypes.node.isRequired,
  rows: PropTypes.arrayOf(PropTypes.object).isRequired,
};

export default Table;
