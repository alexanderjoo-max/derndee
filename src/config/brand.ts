/** The one place to change the name, logo, domain and contacts. */
export const brand = {
  name: 'Derndee',
  nameTh: 'เดินดี',
  domain: 'derndee.com',
  logo: 'brand/derndee-logo.svg',
  tagline: { th: 'ใบปลิวของคุณ เดินไปถึงคน', en: 'Your flyers, on foot' },
  /**
   * Type them in here, or set PUBLIC_SUPPORT_EMAIL, _LINE and _PHONE when building. Leave blank until they are real. Blank ones are hidden, and the live build refuses to run with both blank.
   * lineId is the official account ID including @.
   */
  support: { email: import.meta.env.PUBLIC_SUPPORT_EMAIL || '', lineId: import.meta.env.PUBLIC_SUPPORT_LINE || '', phone: import.meta.env.PUBLIC_SUPPORT_PHONE || '' } as { email: string; lineId: string; phone: string },
};

/** "demo" keeps everything in the visitor's browser. "live" sends requests to the team as messages. See BACKEND.md. */
export const MODE: 'demo' | 'live' = import.meta.env.PUBLIC_MODE === 'live' ? 'live' : 'demo';
export const MAP_STYLE: string = (import.meta.env.PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/positron')
  + (import.meta.env.PUBLIC_MAP_KEY ? `?key=${import.meta.env.PUBLIC_MAP_KEY}` : '');
export const REPO = 'https://github.com/alexanderjoo-max/derndee';
