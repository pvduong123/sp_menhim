export function DataTable({
  columns,
  rows,
  stickyLastColumn = false,
}: Readonly<{ columns: string[]; rows: React.ReactNode[][]; stickyLastColumn?: boolean }>) {
  return (
    <div className="table-wrap">
      <table className={`data-table${stickyLastColumn ? ' sticky-last-column' : ''}`}>
        <thead>
          <tr>
            <th>
              <input type="checkbox" aria-label="Select all rows" />
            </th>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              <td>
                <input type="checkbox" aria-label={`Select row ${index + 1}`} />
              </td>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
