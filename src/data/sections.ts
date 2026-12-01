/**
 * Ordered list of page sections. Navigation, the scroll ruler, and the
 * section counters are all derived from this, so adding or reordering a
 * section is a one-line change.
 *
 * `id` must match the `id` attribute of the section's root element.
 */
export const sections = [
  { id: 'top', index: '00', label: 'Intro', nav: false },
  { id: 'about', index: '01', label: 'About', nav: true },
  { id: 'experience', index: '02', label: 'Experience', nav: true },
  { id: 'education', index: '03', label: 'Education', nav: false },
  { id: 'work', index: '04', label: 'Work', nav: true },
  { id: 'garage', index: '05', label: 'Garage', nav: true },
  { id: 'contact', index: '06', label: 'Contact', nav: true },
] as const;

export type SectionId = (typeof sections)[number]['id'];

export function section(id: SectionId) {
  const found = sections.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown section "${id}"`);
  return found;
}
