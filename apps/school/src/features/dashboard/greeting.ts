export function greetingName(fullName: string, displayTitle: string): string {
  return displayTitle.trim() || fullName.trim().split(/\s+/)[0] || fullName;
}
