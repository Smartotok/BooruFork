// Token-saving mode for the AI: short answers, no picture unless asked, short memory.
export const isEco = () => { try { return localStorage.getItem('booru-ai-eco') === 'on'; } catch { return false; } };
export const setEco = on => { try { localStorage.setItem('booru-ai-eco', on ? 'on' : 'off'); } catch { /* ignore */ } };
