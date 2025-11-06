/**
 * Template renderer utility (client-side safe)
 */

/**
 * Render template with variable values
 */
export function renderTemplate(
  templateText: string,
  variables: Record<string, string>
): string {
  let rendered = templateText;

  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\{${key}\\}`, 'g');
    rendered = rendered.replace(regex, value || `{${key}}`);
  });

  return rendered;
}

