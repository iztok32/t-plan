let counter = 0;

/**
 * Ključ za React pri novih (še neshranjenih) zapisih.
 * crypto.randomUUID() ni na voljo prek nezavarovanega HTTP, zato ga ne uporabljamo.
 */
export function newKey(): string {
    counter += 1;
    return `new-${Date.now()}-${counter}`;
}
