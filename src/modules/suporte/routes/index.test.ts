import { describe, expect, it } from 'vitest';
import ConnectInboxPage from '@/modules/connect/pages/ConnectInboxPage';
import { suporteRoutes } from './index';

describe('suporte routes', () => {
  it('uses the canonical Connect Inbox for the chat queue route', () => {
    const chatRoute = suporteRoutes.find((route) => route.path === 'chat');

    expect(chatRoute).toBeDefined();
    expect(chatRoute?.element).toBe(ConnectInboxPage);
  });
});
