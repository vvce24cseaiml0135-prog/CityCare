export default function DataTable({ columns, rows, maxRows = 15 }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="text-sm text-slate-500 py-8 text-center">
        No records available to display.
      </div>
    );
  }

  const visibleRows = rows.slice(0, maxRows);

  return (
    <div className="overflow-x-auto border border-slate-200 rounded-lg">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            {columns.map((col) => (
              <th
                key={col}
                className="px-4 py-2.5 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider whitespace-nowrap"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-slate-100">
          {visibleRows.map((row, idx) => (
            <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
              {columns.map((col) => (
                <td key={col} className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                  {row[col] !== null && row[col] !== undefined ? String(row[col]) : '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
