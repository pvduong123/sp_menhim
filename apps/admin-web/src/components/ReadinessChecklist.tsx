export function ReadinessChecklist({
  items,
}: Readonly<{ items: Array<{ label: string; checked: boolean }> }>) {
  return (
    <ul className="checklist">
      {items.map((item) => (
        <li key={item.label} className={item.checked ? 'checked' : ''}>
          <span>{item.checked ? '✓' : '!'}</span>
          {item.label}
        </li>
      ))}
    </ul>
  );
}
