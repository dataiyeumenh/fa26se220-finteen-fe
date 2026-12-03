/** The player renders plain content; the studio can select the same content in place. */
export function InspectField({ editor, path, value, label, type = 'text', placeholder = 'Bấm để thêm nội dung' }) {
  if (!editor || editor.readOnly) return value;
  const selected = JSON.stringify(editor.selected?.path) === JSON.stringify(path);
  return <span className={`inspect-edit-target${selected ? ' is-selected' : ''}`} role="button" tabIndex={0}
    aria-label={`Sửa ${label}`} data-inspect-field={path.join('.')} data-empty={value === '' || value == null || undefined}
    onClick={event => { event.stopPropagation(); editor.onSelect({ path, label, type }); }}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); editor.onSelect({ path, label, type }); } }}>
    {value === '' || value == null ? placeholder : value}
  </span>;
}
