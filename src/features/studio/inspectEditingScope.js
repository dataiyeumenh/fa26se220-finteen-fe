import { INSPECT_CONTENT_LABELS, patchInspect } from './variantOps.js';
import { inspectAt, setInspectAt } from './inspectVisualModel.js';

export function personalInspectField(path, value) {
  return typeof path.at(-1) === 'string' && Object.hasOwn(INSPECT_CONTENT_LABELS, path.at(-1)) && (value == null || typeof value === 'string');
}

/** Write only the selected surface field into its existing personalization dimension. */
export function editInspectField(inspect, path, value, answers) {
  if (!answers || !personalInspectField(path, value)) return setInspectAt(inspect, path, value);
  const ownerPath = path.slice(0, -1);
  const owner = inspectAt(inspect, ownerPath);
  const next = patchInspect(owner, { [path.at(-1)]: value }, answers);
  return ownerPath.length ? setInspectAt(inspect, ownerPath, next) : next;
}
