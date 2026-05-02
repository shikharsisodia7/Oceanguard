export function getPublicServerDomain(): string {
  if (process.env.REPLIT_DOMAINS) {
    const first = process.env.REPLIT_DOMAINS.split(",")[0]?.trim();
    if (first) return first;
  }
  if (process.env.REPLIT_DEV_DOMAIN) return process.env.REPLIT_DEV_DOMAIN;
  if (process.env.REPL_SLUG && process.env.REPL_OWNER) {
    return `${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`;
  }
  return "localhost:5000";
}

export function isPublicDomainConfigured(): boolean {
  return Boolean(process.env.REPLIT_DOMAINS || process.env.REPLIT_DEV_DOMAIN || (process.env.REPL_SLUG && process.env.REPL_OWNER));
}
