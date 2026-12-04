/** "Madam Owusu", or the first name when there's no display title (04/01's greeting). */
export function greetingName(fullName: string, displayTitle: string): string {
  return displayTitle.trim() || fullName.trim().split(/\s+/)[0] || fullName;
}
