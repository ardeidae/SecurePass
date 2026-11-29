/**
 * Clipboard access. The value is written only on an explicit user action and is
 * never read back, logged or stored.
 */
export async function copyToClipboard(value: string): Promise<boolean> {
  if (!value) return false;
  try {
    // Undefined in insecure contexts, despite the DOM typings.
    const clipboard = (navigator as Partial<Navigator>).clipboard;
    if (!clipboard) return false;
    await clipboard.writeText(value);
    return true;
  } catch {
    // Permission denied or insecure context (HTTPS is required).
    return false;
  }
}
