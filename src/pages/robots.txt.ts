// The demo build stays out of search through a noindex tag on every page, which crawlers must be able to read.
export const GET = () => new Response('User-agent: *\nAllow: /\n');
