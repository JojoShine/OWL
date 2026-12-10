let nextDescriptionId = 0;

export function connectModalDescription(panel) {
  const description = panel?.querySelector('[data-modal-description]');
  if (!description) return;
  if (!description.id) description.id = `owl-modal-description-${++nextDescriptionId}`;
  panel.setAttribute('aria-describedby', description.id);
}
