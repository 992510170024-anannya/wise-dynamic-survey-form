import PropTypes from 'prop-types';

/**
 * Renders a reusable table from column definitions.
 * @param {object} props Component props.
 * @returns {JSX.Element}
 */
function Table({ columns, rows, emptyState }) {
  if (rows.length === 0) {
    return emptyState;
  }

  return (
    <div className="table-card card">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => (
                <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

Table.propTypes = {
  columns: PropTypes.arrayOf(PropTypes.shape({
    key: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    render: PropTypes.func,
  })).isRequired,
  emptyState: PropTypes.node.isRequired,
  rows: PropTypes.arrayOf(PropTypes.object).isRequired,
};

export default Table;
