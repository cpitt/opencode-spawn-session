export function buildPromptText(task: string, context?: string): string {
  if (context) {
    return `<context>\n${context}\n</context>\n\n${task}`;
  }
  return task;
}

export function generateTitle(task: string): string {
  const firstLine = task.split("\n")[0] || task;
  if (firstLine.length <= 60) return firstLine;
  return `${firstLine.slice(0, 57)}...`;
}
